import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { useSwipeDismiss } from "../../../headless/components/Drawer/use-drawer";
import { domProps } from "../../../headless/utils/dom-props";
import { Drawer, DrawerClose, DrawerContent, DrawerTrigger } from "../Drawer";

/** A sheet of the consumer's own that can be swiped away to the left, by the headless hook. */
function Sheet({ onDismiss }: { onDismiss: () => void }) {
  const swipe = useSwipeDismiss({ side: "left", onDismiss, enabled: true });
  const { listeners, style } = swipe.getSwipeProps();
  return (
    <div data-testid="sheet" {...domProps({ listeners, style })}>
      {swipe.getState().offset !== 0 ? "dragging" : "resting"}
    </div>
  );
}

describe("Drawer on Core: what the runtime wires", () => {
  it("renders Core's parts, and its trigger points at the content while it is open", async () => {
    const { baseElement } = render(
      <Drawer side="bottom">
        <DrawerTrigger>Open</DrawerTrigger>
        <DrawerContent aria-label="Filters">
          <DrawerClose>Done</DrawerClose>
        </DrawerContent>
      </Drawer>,
    );
    const trigger = screen.getByText("Open");
    expect(trigger).toHaveAttribute("aria-haspopup", "dialog");
    expect(trigger).not.toHaveAttribute("aria-controls");
    await userEvent.setup().click(trigger);
    const drawer = screen.getByRole("dialog", { name: "Filters" });
    expect(trigger).toHaveAttribute("aria-controls", drawer.id);
    expect(drawer).toHaveAttribute("data-side", "bottom");
    expect(drawer).toHaveAttribute("aria-modal", "true");
    expect(drawer).not.toHaveAttribute("aria-labelledby");
    expect(screen.getByRole("button", { name: "Done" })).toBeInTheDocument();
    expect(baseElement.querySelector(".wui-drawer-overlay")).toHaveAttribute("aria-hidden", "true");
  });

  it("shows a drag while it lasts, through the consumer's own style", async () => {
    const user = userEvent.setup();
    render(
      <Drawer defaultOpen side="right">
        <DrawerContent style={{ color: "red" }}>Body</DrawerContent>
      </Drawer>,
    );
    const drawer = screen.getByRole("dialog");
    await user.pointer({ keys: "[TouchA>]", target: drawer, coords: { clientX: 100, clientY: 0 } });
    await user.pointer({
      pointerName: "TouchA",
      target: drawer,
      coords: { clientX: 130, clientY: 0 },
    });
    expect(drawer.style.transform).toBe("translateX(30px)");
    expect(drawer.style.color).toBe("red");
    await user.pointer({ keys: "[/TouchA]", target: drawer, coords: { clientX: 130, clientY: 0 } });
    expect(drawer.style.transform).toBe("");
  });

  it("stays open when a press on the overlay is prevented", async () => {
    const user = userEvent.setup();
    const keep = vi.fn((event: Event) => event.preventDefault());
    const { baseElement } = render(
      <Drawer defaultOpen>
        <DrawerContent onInteractOutside={keep}>Body</DrawerContent>
      </Drawer>,
    );
    await user.click(baseElement.querySelector(".wui-drawer-overlay") as Element);
    expect(keep).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("keeps the headless useSwipeDismiss working on its own", async () => {
    const onDismiss = vi.fn();
    const user = userEvent.setup();
    render(<Sheet onDismiss={onDismiss} />);
    const sheet = screen.getByTestId("sheet");
    await user.pointer({ keys: "[TouchA>]", target: sheet, coords: { clientX: 200, clientY: 0 } });
    await user.pointer({
      pointerName: "TouchA",
      target: sheet,
      coords: { clientX: 120, clientY: 0 },
    });
    expect(sheet).toHaveTextContent("dragging");
    expect(sheet.style.transform).toBe("translateX(-80px)");
    await user.pointer({ keys: "[/TouchA]", target: sheet, coords: { clientX: 120, clientY: 0 } });
    expect(onDismiss).toHaveBeenCalledTimes(1);
    expect(sheet).toHaveTextContent("resting");
  });
});
