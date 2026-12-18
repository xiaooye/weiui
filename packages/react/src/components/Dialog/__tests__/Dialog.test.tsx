import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogOverlay,
  DialogTitle,
  DialogTrigger,
} from "../Dialog";

function TestDialog() {
  return (
    <Dialog>
      <DialogTrigger>Open</DialogTrigger>
      <DialogContent>
        <DialogTitle>Title</DialogTitle>
        <DialogDescription>Description</DialogDescription>
        <DialogClose>Close</DialogClose>
      </DialogContent>
    </Dialog>
  );
}

describe("Dialog (react)", () => {
  it("renders content to document.body via Portal when open", async () => {
    const { container } = render(<TestDialog />);
    await userEvent.setup().click(screen.getByText("Open"));
    const dialog = screen.getByRole("dialog");
    // dialog should not be a descendant of the initial render container
    expect(container.contains(dialog)).toBe(false);
    // dialog should be attached under document.body
    expect(document.body.contains(dialog)).toBe(true);
  });

  it("renders overlay backdrop when content open", async () => {
    const { baseElement } = render(<TestDialog />);
    await userEvent.setup().click(screen.getByText("Open"));
    const overlay = baseElement.querySelector(".wui-dialog__overlay");
    expect(overlay).not.toBeNull();
  });

  it("applies wui-dialog__content class to content", async () => {
    render(<TestDialog />);
    await userEvent.setup().click(screen.getByText("Open"));
    const dialog = screen.getByRole("dialog");
    expect(dialog).toHaveClass("wui-dialog__content");
  });

  it("DialogOverlay renders with wui-dialog__overlay class, inside its Dialog", () => {
    const { container } = render(
      <Dialog>
        <DialogOverlay data-testid="ov" />
      </Dialog>,
    );
    expect(container.querySelector(".wui-dialog__overlay")).not.toBeNull();
  });

  it("Escape key closes the dialog", async () => {
    const user = userEvent.setup();
    render(<TestDialog />);
    await user.click(screen.getByText("Open"));
    expect(screen.queryByRole("dialog")).not.toBeNull();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("locks body scroll when open and restores on close", async () => {
    const user = userEvent.setup();
    const originalOverflow = document.body.style.overflow;
    render(<TestDialog />);
    expect(document.body.style.overflow).toBe(originalOverflow);
    await user.click(screen.getByText("Open"));
    expect(document.body.style.overflow).toBe("hidden");
    await user.keyboard("{Escape}");
    expect(document.body.style.overflow).toBe(originalOverflow);
  });

  it("focuses first focusable element when opened", async () => {
    const user = userEvent.setup();
    render(<TestDialog />);
    await user.click(screen.getByText("Open"));
    // DialogClose is the first focusable button inside content
    expect(document.activeElement).toBe(screen.getByText("Close"));
  });

  it("applies size modifier class (default md)", async () => {
    const user = userEvent.setup();
    render(<TestDialog />);
    await user.click(screen.getByText("Open"));
    expect(screen.getByRole("dialog")).toHaveClass("wui-dialog__content--md");
  });

  it("applies explicit size modifier class (lg)", async () => {
    const user = userEvent.setup();
    render(
      <Dialog>
        <DialogTrigger>Open</DialogTrigger>
        <DialogContent size="lg">
          <DialogClose>Close</DialogClose>
        </DialogContent>
      </Dialog>,
    );
    await user.click(screen.getByText("Open"));
    expect(screen.getByRole("dialog")).toHaveClass("wui-dialog__content--lg");
  });
});

describe("Dialog P1 additions", () => {
  it("modal={false} skips body scroll lock", () => {
    const before = document.body.style.overflow;
    render(
      <Dialog defaultOpen modal={false}>
        <DialogContent>Hi</DialogContent>
      </Dialog>,
    );
    expect(document.body.style.overflow).toBe(before);
  });

  it("onInteractOutside called with preventable event", async () => {
    const user = userEvent.setup();
    const onInteract = vi.fn((e: Event) => e.preventDefault());
    render(
      <>
        <Dialog defaultOpen>
          <DialogContent onInteractOutside={onInteract}>Body</DialogContent>
        </Dialog>
        <button data-testid="outside">Outside</button>
      </>,
    );
    await user.click(screen.getByTestId("outside"));
    expect(onInteract).toHaveBeenCalled();
    expect(screen.getByText("Body")).toBeInTheDocument();
  });

  it("onEscapeKeyDown called with preventable event", async () => {
    const user = userEvent.setup();
    const onEsc = vi.fn((e: Event) => e.preventDefault());
    render(
      <Dialog defaultOpen>
        <DialogContent onEscapeKeyDown={onEsc}>Body</DialogContent>
      </Dialog>,
    );
    await user.keyboard("{Escape}");
    expect(onEsc).toHaveBeenCalled();
    expect(screen.getByText("Body")).toBeInTheDocument();
  });

  it("nested dialogs get increasing z-index", () => {
    render(
      <Dialog defaultOpen>
        <DialogContent data-testid="outer">
          Outer
          <Dialog defaultOpen>
            <DialogContent data-testid="inner">Inner</DialogContent>
          </Dialog>
        </DialogContent>
      </Dialog>,
    );
    const outer = screen.getByTestId("outer");
    const inner = screen.getByTestId("inner");
    const outerZ = parseInt(outer.style.zIndex || "0", 10);
    const innerZ = parseInt(inner.style.zIndex || "0", 10);
    expect(innerZ).toBeGreaterThan(outerZ);
  });
});
