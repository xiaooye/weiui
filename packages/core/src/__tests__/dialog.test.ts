import { describe, expect, it, vi } from "vitest";
import { createDialogController, type WeiUIEvent } from "../index";

describe("dialog: parts and relationships", () => {
  it("names its content by its title and description, and its trigger points at the content", () => {
    const controller = createDialogController({ id: "d" });
    const trigger = controller.getTriggerProps().attributes;
    const content = controller.getContentProps().attributes;
    expect(trigger).toMatchObject({ "aria-haspopup": "dialog", "aria-controls": content?.id });
    expect(content).toMatchObject({ role: "dialog", "aria-modal": true });
    expect(content?.["aria-labelledby"]).toBe(controller.getTitleProps().attributes?.id);
    expect(content?.["aria-describedby"]).toBe(controller.getDescriptionProps().attributes?.id);
  });

  it("names every part after the component it is given", () => {
    const controller = createDialogController({ id: "d", component: "sheet" });
    for (const props of [
      controller.getTriggerProps(),
      controller.getContentProps(),
      controller.getOverlayProps(),
      controller.getTitleProps(),
      controller.getCloseProps(),
    ])
      expect(props.attributes?.["data-wui-component"]).toBe("sheet");
  });

  it("points at content that is not rendered while closed only once it is open", () => {
    const controller = createDialogController({ id: "d", closedContent: "unmounted" });
    expect(controller.getTriggerProps().attributes?.["aria-controls"]).toBeUndefined();
    controller.getTriggerProps().listeners?.click?.({});
    expect(controller.getTriggerProps().attributes).toMatchObject({
      "aria-controls": "d-content",
      "aria-expanded": true,
      "data-state": "open",
    });
    expect(controller.getContentProps().attributes).not.toHaveProperty("hidden");
  });
});

describe("dialog: modality", () => {
  it("is modal unless told otherwise, and reads the owner's mind when asked", () => {
    expect(createDialogController({ id: "d" }).isModal()).toBe(true);
    let modal = false;
    const controller = createDialogController({ id: "d", modal: () => modal });
    expect(controller.isModal()).toBe(false);
    expect(controller.getContentProps().attributes?.["aria-modal"]).toBeUndefined();
    modal = true;
    expect(controller.getContentProps().attributes?.["aria-modal"]).toBe(true);
  });
});

describe("dialog: the overlay", () => {
  it("is hidden from assistive technology, and closes the dialog on a click", () => {
    const controller = createDialogController({ id: "d", defaultOpen: true });
    const overlay = controller.getOverlayProps();
    expect(overlay.attributes).toMatchObject({
      "data-part": "overlay",
      "data-state": "open",
      "aria-hidden": true,
      hidden: false,
    });
    overlay.listeners?.click?.({});
    expect(controller.isOpen()).toBe(false);
    // A closed dialog leaves nothing over the page to catch a press.
    expect(controller.getOverlayProps().attributes?.hidden).toBe(true);
  });

  it("listens to nothing when the runtime reports every press outside itself", () => {
    const onInteractOutside = vi.fn((event: WeiUIEvent) => event.preventDefault?.());
    const controller = createDialogController({
      id: "d",
      defaultOpen: true,
      outsideInteraction: "reported",
    });
    expect(controller.getOverlayProps().listeners).toBeUndefined();
    let prevented = false;
    controller.interactOutside(
      {
        get defaultPrevented() {
          return prevented;
        },
        preventDefault: () => {
          prevented = true;
        },
      },
      onInteractOutside,
    );
    expect(onInteractOutside).toHaveBeenCalled();
    expect(controller.isOpen()).toBe(true);
  });
});

describe("dialog: the close button", () => {
  it("is named Close unless its own content names it, and closes the dialog", () => {
    const controller = createDialogController({ id: "d", defaultOpen: true });
    expect(controller.getCloseProps().attributes).toMatchObject({
      type: "button",
      "aria-label": "Close",
    });
    expect(controller.getCloseProps({ label: "Dismiss" }).attributes?.["aria-label"]).toBe(
      "Dismiss",
    );
    const named = controller.getCloseProps({ label: null });
    expect(named.attributes).not.toHaveProperty("aria-label");
    named.listeners?.click?.({});
    expect(controller.isOpen()).toBe(false);
  });
});

describe("dialog: who holds the state", () => {
  it("only asks the owner to close, through Escape, the overlay and the close button", () => {
    const onOpenChange = vi.fn();
    const controller = createDialogController({ id: "d", open: () => true, onOpenChange });
    controller.getContentProps().listeners?.keydown?.({ key: "Escape", preventDefault: vi.fn() });
    controller.getOverlayProps().listeners?.click?.({});
    controller.getCloseProps().listeners?.click?.({});
    expect(onOpenChange.mock.calls).toEqual([[false], [false], [false]]);
    expect(controller.isOpen()).toBe(true);
    expect(controller.getState().open).toBe(false);
  });
});
