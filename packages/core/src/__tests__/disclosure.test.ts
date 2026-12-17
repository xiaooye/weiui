import { describe, expect, it, vi } from "vitest";
import { createDisclosureController, type WeiUIEvent } from "../index";

/** A key event as far as the controller reads it, whose `preventDefault` really prevents. */
function key(name: string, prevented = false) {
  const event: WeiUIEvent & { defaultPrevented: boolean } = {
    key: name,
    defaultPrevented: prevented,
    preventDefault: vi.fn(() => {
      event.defaultPrevented = true;
    }),
  };
  return event;
}

const open = (extra: Partial<Parameters<typeof createDisclosureController>[0]> = {}) =>
  createDisclosureController({ id: "d", component: "disclosure", defaultOpen: true, ...extra });

describe("disclosure: who holds the state", () => {
  it("holds it itself by default, and reports only real changes", () => {
    const onOpenChange = vi.fn();
    const controller = createDisclosureController({ id: "d", component: "x", onOpenChange });
    controller.close();
    expect(onOpenChange).not.toHaveBeenCalled();
    controller.toggle();
    expect(controller.isOpen()).toBe(true);
    expect(controller.getState().open).toBe(true);
    expect(onOpenChange).toHaveBeenLastCalledWith(true);
  });

  it("shows the owner's value and only asks, when the owner holds it", () => {
    let held: boolean | undefined = false;
    const onOpenChange = vi.fn();
    const controller = createDisclosureController({
      id: "d",
      component: "x",
      open: () => held,
      onOpenChange,
    });
    const before = controller.getState();

    controller.getTriggerProps().listeners?.click?.({});
    expect(onOpenChange).toHaveBeenLastCalledWith(true);
    expect(controller.isOpen()).toBe(false);
    expect(controller.getState()).toBe(before);

    held = true;
    expect(controller.isOpen()).toBe(true);
    expect(controller.getContentProps().attributes).toMatchObject({
      "data-state": "open",
      hidden: false,
    });
    controller.open();
    expect(onOpenChange).toHaveBeenCalledTimes(1);

    // An owner that lets go hands the state back to the controller.
    held = undefined;
    expect(controller.isOpen()).toBe(false);
  });
});

describe("disclosure: closed content", () => {
  it("is hidden by attribute by default, and always named by the trigger", () => {
    const controller = createDisclosureController({ id: "d", component: "x" });
    expect(controller.getContentProps().attributes).toMatchObject({ hidden: true });
    expect(controller.getContentProps().attributes).not.toHaveProperty("inert");
    expect(controller.getTriggerProps().attributes?.["aria-controls"]).toBe("d-content");
  });

  it("is inert instead, for a stylesheet that animates it", () => {
    const controller = createDisclosureController({
      id: "d",
      component: "x",
      closedContent: "inert",
    });
    expect(controller.getContentProps().attributes).toMatchObject({ inert: true });
    expect(controller.getContentProps().attributes).not.toHaveProperty("hidden");
  });

  it("carries neither when it is not rendered, and is named only while it is there", () => {
    const controller = createDisclosureController({
      id: "d",
      component: "x",
      closedContent: "unmounted",
    });
    expect(controller.getTriggerProps().attributes?.["aria-controls"]).toBeUndefined();
    controller.open();
    expect(controller.getTriggerProps().attributes?.["aria-controls"]).toBe("d-content");
    controller.close();
    const content = controller.getContentProps().attributes;
    expect(content).not.toHaveProperty("hidden");
    expect(content).not.toHaveProperty("inert");
    expect(content?.["data-state"]).toBe("closed");
  });
});

describe("disclosure: Escape", () => {
  it("closes the content, and leaves other keys alone", () => {
    const controller = open();
    const enter = key("Enter");
    controller.getContentProps().listeners?.keydown?.(enter);
    expect(enter.preventDefault).not.toHaveBeenCalled();
    expect(controller.isOpen()).toBe(true);

    const pressed = key("Escape");
    controller.getContentProps().listeners?.keydown?.(pressed);
    expect(pressed.preventDefault).toHaveBeenCalled();
    expect(controller.isOpen()).toBe(false);
  });

  it("asks the owner first, who can keep the content open", () => {
    const controller = open();
    const onEscapeKeyDown = vi.fn((event: WeiUIEvent) => event.preventDefault?.());
    const pressed = key("Escape");
    controller.getContentProps({ onEscapeKeyDown }).listeners?.keydown?.(pressed);
    expect(onEscapeKeyDown).toHaveBeenCalledWith(pressed);
    expect(controller.isOpen()).toBe(true);

    const allowed = key("Escape");
    controller.getContentProps({ onEscapeKeyDown: vi.fn() }).listeners?.keydown?.(allowed);
    expect(controller.isOpen()).toBe(false);
  });

  it("closes on an Escape handled inside, unless told to leave such an Escape alone", () => {
    const plain = open();
    plain.getContentProps().listeners?.keydown?.(key("Escape", true));
    expect(plain.isOpen()).toBe(false);

    const layered = open({ ignoreHandledEscape: true });
    const onEscapeKeyDown = vi.fn();
    layered.getContentProps({ onEscapeKeyDown }).listeners?.keydown?.(key("Escape", true));
    expect(layered.isOpen()).toBe(true);
    expect(onEscapeKeyDown).not.toHaveBeenCalled();
    layered.getContentProps().listeners?.keydown?.(key("Escape"));
    expect(layered.isOpen()).toBe(false);
  });

  it("does not mistake an Escape prevented before it was asked about for the owner's answer", () => {
    const controller = open();
    controller
      .getContentProps({ onEscapeKeyDown: vi.fn() })
      .listeners?.keydown?.(key("Escape", true));
    expect(controller.isOpen()).toBe(false);
  });
});

describe("disclosure: a press outside", () => {
  it("closes the content, unless the owner, asked first, prevents it", () => {
    const controller = open();
    const keep = vi.fn((event: WeiUIEvent) => event.preventDefault?.());
    const press = key("");
    controller.interactOutside(press, keep);
    expect(keep).toHaveBeenCalledWith(press);
    expect(controller.isOpen()).toBe(true);

    controller.interactOutside(key(""), vi.fn());
    expect(controller.isOpen()).toBe(false);
  });

  it("needs no event, and asks nothing while the content is closed", () => {
    const controller = open();
    controller.interactOutside();
    expect(controller.isOpen()).toBe(false);
    const ask = vi.fn();
    controller.interactOutside(key(""), ask);
    expect(ask).not.toHaveBeenCalled();
  });

  it("reports the close to the owner, who holds the state", () => {
    const onOpenChange = vi.fn();
    const controller = createDisclosureController({
      id: "d",
      component: "x",
      open: () => true,
      onOpenChange,
    });
    controller.interactOutside();
    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(controller.isOpen()).toBe(true);
  });
});
