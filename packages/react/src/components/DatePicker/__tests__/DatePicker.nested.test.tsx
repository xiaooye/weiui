import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "../../Dialog";
import { Drawer, DrawerContent, DrawerTrigger } from "../../Drawer";
import { DatePicker } from "../DatePicker";

/*
 * A date picker in a dialog in a drawer, on the fallback path (jsdom has no top layer): each
 * overlay is rendered through a portal, and Core's stack of open overlays and its stacking keep
 * them in order — each above the one it opened in, a press or an Escape answered by the topmost
 * alone, and focus given back to each one's own trigger as it closes.
 */
function Nested() {
  return (
    <>
      <button type="button">Page</button>
      <Drawer>
        <DrawerTrigger>Open drawer</DrawerTrigger>
        <DrawerContent aria-label="Settings" data-testid="drawer">
          <Dialog>
            <DialogTrigger>Open dialog</DialogTrigger>
            <DialogContent data-testid="dialog">
              <DialogTitle>Plan</DialogTitle>
              <button type="button">In dialog</button>
              <DatePicker label="Due" defaultValue={new Date(2025, 2, 14)} />
            </DialogContent>
          </Dialog>
        </DrawerContent>
      </Drawer>
    </>
  );
}

const zIndex = (element: HTMLElement) => Number.parseInt(element.style.zIndex || "0", 10);
const picker = () => screen.queryByRole("dialog", { name: "Choose date" });
const press = (element: Element) => {
  fireEvent.pointerDown(element);
  fireEvent.mouseDown(element);
  fireEvent.pointerUp(element);
  fireEvent.mouseUp(element);
};

async function openAll(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole("button", { name: "Open drawer" }));
  await user.click(screen.getByRole("button", { name: "Open dialog" }));
  await user.click(screen.getByRole("button", { name: /^Due\b/ }));
}

describe("DatePicker in a Dialog in a Drawer", () => {
  it("stacks each overlay above the one it opened in, the picker inside the dialog", async () => {
    const user = userEvent.setup();
    render(<Nested />);
    await openAll(user);
    const drawer = screen.getByTestId("drawer");
    const dialog = screen.getByTestId("dialog");
    const popup = picker();
    expect(popup).not.toBeNull();
    // Rendered into the dialog it opened in: its focus trap and its inside hold it.
    expect(dialog.contains(popup)).toBe(true);
    expect(popup).toHaveAttribute("data-wui-layer", "fallback");
    expect(zIndex(dialog)).toBeGreaterThan(zIndex(drawer));
    expect(zIndex(popup as HTMLElement)).toBeGreaterThan(zIndex(dialog));
  });

  it("closes only the topmost on a press outside, and nothing on a press inside the picker", async () => {
    const user = userEvent.setup();
    render(<Nested />);
    await openAll(user);
    // In the picker: everything stays.
    act(() => press(picker() as HTMLElement));
    expect(picker()).not.toBeNull();
    // In the dialog, outside the picker: the picker closes, the dialog and the drawer stay.
    const insideDialog = screen.getByRole("button", { name: "In dialog" });
    fireEvent.pointerDown(insideDialog);
    expect(picker()).not.toBeNull();
    fireEvent.pointerUp(picker() as HTMLElement);
    expect(picker()).not.toBeNull();
    act(() => press(insideDialog));
    expect(picker()).toBeNull();
    expect(screen.getByTestId("dialog")).toBeInTheDocument();
    // On the page: the dialog, now the topmost, closes; the drawer stays.
    act(() => press(screen.getByRole("button", { name: "Page" })));
    expect(screen.queryByTestId("dialog")).toBeNull();
    expect(screen.getByTestId("drawer")).toHaveAttribute("data-state", "open");
  });

  it("closes one overlay per Escape, innermost first, giving focus back to each one's trigger", async () => {
    const user = userEvent.setup();
    render(<Nested />);
    await openAll(user);
    // Focus went into the calendar.
    expect(picker()?.contains(document.activeElement)).toBe(true);
    await user.keyboard("{Escape}");
    expect(picker()).toBeNull();
    expect(screen.getByRole("button", { name: /^Due\b/ })).toHaveFocus();
    expect(screen.getByTestId("dialog")).toBeInTheDocument();

    await user.keyboard("{Escape}");
    expect(screen.queryByTestId("dialog")).toBeNull();
    expect(screen.getByRole("button", { name: "Open dialog" })).toHaveFocus();
    expect(screen.getByTestId("drawer")).toHaveAttribute("data-state", "open");

    await user.keyboard("{Escape}");
    expect(screen.getByTestId("drawer")).toHaveAttribute("data-state", "closed");
    expect(screen.getByRole("button", { name: "Open drawer" })).toHaveFocus();
  });

  it("keeps Tab inside the dialog from the picker, which is rendered in it", async () => {
    const user = userEvent.setup();
    render(<Nested />);
    await openAll(user);
    const dialog = screen.getByTestId("dialog");
    for (let step = 0; step < 12; step += 1) {
      await user.tab();
      expect(dialog.contains(document.activeElement)).toBe(true);
    }
  });
});
