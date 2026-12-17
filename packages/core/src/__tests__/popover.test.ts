import { describe, expect, it, vi } from "vitest";
import { createPopoverController, type PartElement, partSelector, type WeiUIEvent } from "../index";

/** An element as far as the controller reads it: what `closest` finds above it. */
function element(above: Record<string, unknown> = {}): PartElement {
  return {
    focus: vi.fn(),
    querySelectorAll: () => [],
    closest: (selector) => above[selector] ?? null,
  };
}

/** A press, as the runtime reports it, whose `preventDefault` really prevents. */
function press(target: unknown) {
  const event: WeiUIEvent & { defaultPrevented: boolean } = {
    target,
    defaultPrevented: false,
    preventDefault: () => {
      event.defaultPrevented = true;
    },
  };
  return event;
}

describe("popover: parts and relationships", () => {
  it("says its trigger opens a dialog-like layer, and points at the content", () => {
    const controller = createPopoverController({ id: "p" });
    const trigger = controller.getTriggerProps().attributes;
    expect(trigger).toMatchObject({
      "data-wui-component": "popover",
      "data-part": "trigger",
      id: "p-trigger",
      "aria-haspopup": "dialog",
      "aria-expanded": false,
      "aria-controls": controller.getContentProps().attributes?.id,
    });
  });

  it("gives the content the role its trigger announces, and says so when it is modal", () => {
    expect(createPopoverController({ id: "p" }).getContentProps().attributes).toMatchObject({
      role: "dialog",
    });
    expect(
      createPopoverController({ id: "p" }).getContentProps().attributes?.["aria-modal"],
    ).toBeUndefined();
    expect(
      createPopoverController({ id: "p", modal: true }).getContentProps().attributes,
    ).toMatchObject({ role: "dialog", "aria-modal": true });
  });

  it("points at content that is not rendered while closed only once it is open", () => {
    const controller = createPopoverController({ id: "p", closedContent: "unmounted" });
    expect(controller.getTriggerProps().attributes?.["aria-controls"]).toBeUndefined();
    controller.getTriggerProps().listeners?.click?.({});
    expect(controller.getTriggerProps().attributes).toMatchObject({
      "aria-controls": "p-content",
      "aria-expanded": true,
      "data-state": "open",
    });
  });

  it("hides its arrow from assistive technology", () => {
    expect(createPopoverController({ id: "p" }).getArrowProps().attributes).toMatchObject({
      "data-wui-component": "popover",
      "data-part": "arrow",
      "aria-hidden": true,
    });
  });
});

describe("popover: the close button", () => {
  it("is named Close unless its own content names it, and closes the popover", () => {
    const controller = createPopoverController({ id: "p", defaultOpen: true });
    expect(controller.getCloseProps().attributes).toMatchObject({
      type: "button",
      "aria-label": "Close",
    });
    const named = controller.getCloseProps({ label: null });
    expect(named.attributes).not.toHaveProperty("aria-label");
    named.listeners?.click?.({});
    expect(controller.isOpen()).toBe(false);
  });
});

describe("popover: a press outside", () => {
  /** Something inside the trigger with this ID: the trigger itself, or its icon. */
  const onTrigger = (id: string) => element({ [partSelector("popover", "trigger")]: { id } });

  it("closes the content, unless the owner, asked first, prevents it", () => {
    const controller = createPopoverController({ id: "p", defaultOpen: true });
    const keep = vi.fn((event: WeiUIEvent) => event.preventDefault?.());
    controller.interactOutside(press(element()), keep);
    expect(keep).toHaveBeenCalled();
    expect(controller.isOpen()).toBe(true);
    controller.interactOutside(press(element()));
    expect(controller.isOpen()).toBe(false);
  });

  it("leaves a press on its own trigger to the trigger's click, telling the owner all the same", () => {
    const controller = createPopoverController({ id: "p", defaultOpen: true });
    const told = vi.fn();
    controller.interactOutside(press(onTrigger("p-trigger")), told);
    expect(told).toHaveBeenCalledTimes(1);
    expect(controller.isOpen()).toBe(true);

    // The click that follows the press toggles it closed, once.
    controller.getTriggerProps().listeners?.click?.({});
    expect(controller.isOpen()).toBe(false);
  });

  it("treats another popover's trigger as outside", () => {
    const controller = createPopoverController({ id: "p", defaultOpen: true });
    controller.interactOutside(press(onTrigger("q-trigger")));
    expect(controller.isOpen()).toBe(false);
  });

  it("asks nothing while the content is closed", () => {
    const controller = createPopoverController({ id: "p" });
    const told = vi.fn();
    controller.interactOutside(press(onTrigger("p-trigger")), told);
    controller.interactOutside(press(element()), told);
    expect(told).not.toHaveBeenCalled();
  });
});

describe("popover: a scroll outside", () => {
  it("closes the content, as the anchor has moved", () => {
    const onOpenChange = vi.fn();
    const controller = createPopoverController({ id: "p", open: () => true, onOpenChange });
    controller.scrollOutside();
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("leaves it open when it is to stay open on scroll, as the owner says at the time", () => {
    let sticky = true;
    const controller = createPopoverController({
      id: "p",
      defaultOpen: true,
      stickyOnScroll: () => sticky,
    });
    controller.scrollOutside();
    expect(controller.isOpen()).toBe(true);
    sticky = false;
    controller.scrollOutside();
    expect(controller.isOpen()).toBe(false);
  });

  it("reports nothing when the content is already closed", () => {
    const onOpenChange = vi.fn();
    createPopoverController({ id: "p", onOpenChange }).scrollOutside();
    expect(onOpenChange).not.toHaveBeenCalled();
  });
});

describe("popover: Escape and modality", () => {
  it("closes on Escape, and leaves an Escape handled inside alone when told to", () => {
    const controller = createPopoverController({
      id: "p",
      defaultOpen: true,
      ignoreHandledEscape: true,
    });
    const handled = press(null);
    handled.key = "Escape";
    handled.defaultPrevented = true;
    controller.getContentProps().listeners?.keydown?.(handled);
    expect(controller.isOpen()).toBe(true);
    const fresh = press(null);
    fresh.key = "Escape";
    controller.getContentProps().listeners?.keydown?.(fresh);
    expect(fresh.defaultPrevented).toBe(true);
    expect(controller.isOpen()).toBe(false);
  });

  it("is not modal unless told so, and reads the owner's mind when asked", () => {
    expect(createPopoverController({ id: "p" }).isModal()).toBe(false);
    let modal = true;
    const controller = createPopoverController({ id: "p", modal: () => modal });
    expect(controller.isModal()).toBe(true);
    modal = false;
    expect(controller.isModal()).toBe(false);
  });
});
