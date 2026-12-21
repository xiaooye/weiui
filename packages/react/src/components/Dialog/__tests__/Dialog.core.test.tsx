import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "../Dialog";

/** A dialog whose owner holds its open state. */
function Owned() {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger>Open</DialogTrigger>
      <DialogContent>
        <DialogClose>Close</DialogClose>
      </DialogContent>
    </Dialog>
  );
}

describe("Dialog on Core: what the runtime wires", () => {
  it("relates trigger, content, title and description by Core's IDs", async () => {
    render(
      <Dialog>
        <DialogTrigger>Open</DialogTrigger>
        <DialogContent>
          <DialogTitle>Title</DialogTitle>
          <DialogDescription>Description</DialogDescription>
          <DialogClose>Cancel</DialogClose>
        </DialogContent>
      </Dialog>,
    );
    const trigger = screen.getByText("Open");
    expect(trigger).not.toHaveAttribute("aria-controls");
    expect(trigger).toHaveAttribute("type", "button");
    await userEvent.setup().click(trigger);
    const dialog = screen.getByRole("dialog", { name: "Title", description: "Description" });
    expect(trigger).toHaveAttribute("aria-controls", dialog.id);
    expect(dialog).toHaveAttribute("data-state", "open");
    expect(dialog).not.toHaveAttribute("hidden");
    // The close button keeps the name its content gives it.
    expect(screen.getByRole("button", { name: "Cancel" })).toBeInTheDocument();
  });

  it("says aria-modal only when modal", () => {
    render(
      <Dialog defaultOpen modal={false}>
        <DialogContent>Body</DialogContent>
      </Dialog>,
    );
    expect(screen.getByRole("dialog")).not.toHaveAttribute("aria-modal");
  });

  it("shows the owner's open state, and only asks it to change", async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    const { rerender } = render(
      <Dialog open={false} onOpenChange={onOpenChange}>
        <DialogTrigger>Open</DialogTrigger>
        <DialogContent>
          <DialogClose>Close</DialogClose>
        </DialogContent>
      </Dialog>,
    );
    await user.click(screen.getByText("Open"));
    expect(onOpenChange).toHaveBeenLastCalledWith(true);
    expect(screen.queryByRole("dialog")).toBeNull();

    rerender(
      <Dialog open onOpenChange={onOpenChange}>
        <DialogTrigger>Open</DialogTrigger>
        <DialogContent>
          <DialogClose>Close</DialogClose>
        </DialogContent>
      </Dialog>,
    );
    await user.click(screen.getByText("Close"));
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("follows an owner that holds the state", async () => {
    const user = userEvent.setup();
    render(<Owned />);
    await user.click(screen.getByText("Open"));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("closes only the innermost of nested dialogs on Escape", async () => {
    const user = userEvent.setup();
    render(
      <Dialog defaultOpen>
        <DialogContent data-testid="outer">
          <Dialog defaultOpen>
            <DialogContent data-testid="inner">
              <button type="button">Inner</button>
            </DialogContent>
          </Dialog>
        </DialogContent>
      </Dialog>,
    );
    screen.getByText("Inner").focus();
    await user.keyboard("{Escape}");
    expect(screen.queryByTestId("inner")).toBeNull();
    expect(screen.getByTestId("outer")).toBeInTheDocument();
  });

  it("closes only the innermost of nested dialogs on a press outside both", async () => {
    const user = userEvent.setup();
    render(
      <>
        <button type="button">Page</button>
        <Dialog defaultOpen>
          <DialogContent data-testid="outer">
            <Dialog defaultOpen>
              <DialogContent data-testid="inner">
                <button type="button">Inner</button>
              </DialogContent>
            </Dialog>
          </DialogContent>
        </Dialog>
      </>,
    );
    await user.click(screen.getByText("Page"));
    expect(screen.queryByTestId("inner")).toBeNull();
    expect(screen.getByTestId("outer")).toBeInTheDocument();
    // With the inner one gone, the outer is the topmost: the next press outside closes it.
    await user.click(screen.getByText("Page"));
    expect(screen.queryByTestId("outer")).toBeNull();
  });

  it("does not close the outer dialog on a press inside the inner one", async () => {
    const user = userEvent.setup();
    render(
      <Dialog defaultOpen>
        <DialogContent data-testid="outer">
          <Dialog defaultOpen>
            <DialogContent data-testid="inner">
              <button type="button">Inner</button>
            </DialogContent>
          </Dialog>
        </DialogContent>
      </Dialog>,
    );
    await user.click(screen.getByText("Inner"));
    expect(screen.getByTestId("inner")).toBeInTheDocument();
    expect(screen.getByTestId("outer")).toBeInTheDocument();
  });

  it("keeps the outer dialog open too when the inner one is kept open on Escape", async () => {
    const user = userEvent.setup();
    render(
      <Dialog defaultOpen>
        <DialogContent data-testid="outer">
          <Dialog defaultOpen>
            <DialogContent data-testid="inner" onEscapeKeyDown={(event) => event.preventDefault()}>
              <button type="button">Inner</button>
            </DialogContent>
          </Dialog>
        </DialogContent>
      </Dialog>,
    );
    screen.getByText("Inner").focus();
    await user.keyboard("{Escape}");
    expect(screen.getByTestId("inner")).toBeInTheDocument();
    expect(screen.getByTestId("outer")).toBeInTheDocument();
  });

  it("stays open when a press on the overlay is prevented, and closes on one that is not", async () => {
    const user = userEvent.setup();
    const keep = vi.fn((event: Event) => event.preventDefault());
    const { baseElement, rerender } = render(
      <Dialog defaultOpen>
        <DialogContent onInteractOutside={keep}>Body</DialogContent>
      </Dialog>,
    );
    const overlay = () => baseElement.querySelector(".wui-dialog__overlay");
    expect(overlay()).toHaveAttribute("aria-hidden", "true");
    expect(overlay()).toHaveAttribute("data-part", "overlay");
    await user.click(overlay() as Element);
    expect(keep).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("dialog")).toBeInTheDocument();

    rerender(
      <Dialog defaultOpen>
        <DialogContent>Body</DialogContent>
      </Dialog>,
    );
    await user.click(overlay() as Element);
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("lets the consumer's own handler veto Core's", async () => {
    const user = userEvent.setup();
    render(
      <Dialog defaultOpen>
        <DialogContent onKeyDown={(event) => event.preventDefault()}>Body</DialogContent>
      </Dialog>,
    );
    await user.keyboard("{Escape}");
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });
});
