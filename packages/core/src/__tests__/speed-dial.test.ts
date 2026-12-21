import { describe, expect, it, vi } from "vitest";
import {
  createSpeedDialController,
  type PartElement,
  partSelector,
  type SpeedDialOptions,
  speedDialMenuSide,
  type TooltipScheduler,
  type WeiUIEvent,
} from "../index";

/**
 * A page of one dial, as far as the controller reads it: its root, its trigger, its menu and the
 * actions in the menu. Every part finds the root above it; the root finds the parts it is asked for.
 */
function page(actionCount: number) {
  const part = () => ({
    focus: vi.fn(),
    closest: (selector: string) => (selector === partSelector("speed-dial", "root") ? root : null),
    querySelectorAll: () => [],
  });
  const trigger = part();
  const menu = part();
  const actions = Array.from({ length: actionCount }, part);
  const root: PartElement = {
    focus: vi.fn(),
    closest: () => root,
    querySelectorAll: (selector) => {
      if (selector === partSelector("speed-dial", "trigger")) return [trigger];
      if (selector === partSelector("speed-dial", "action")) return actions;
      return [];
    },
  };
  return { root, trigger, menu, actions };
}

/** A key event as far as the controller reads it, whose `preventDefault` really prevents. */
function key(name: string, currentTarget: unknown) {
  const event: WeiUIEvent & { defaultPrevented: boolean } = {
    key: name,
    currentTarget,
    target: currentTarget,
    defaultPrevented: false,
    preventDefault: vi.fn(() => {
      event.defaultPrevented = true;
    }),
  };
  return event;
}

/** A clock the test moves by hand. */
function manualClock() {
  const waiting = new Set<{ at: number; run: () => void }>();
  let now = 0;
  const scheduler: TooltipScheduler = (run, ms) => {
    const entry = { at: now + ms, run };
    waiting.add(entry);
    return () => waiting.delete(entry);
  };
  const advance = (ms: number) => {
    now += ms;
    for (const entry of [...waiting])
      if (entry.at <= now) {
        waiting.delete(entry);
        entry.run();
      }
  };
  return { scheduler, advance };
}

const dial = (options: Partial<SpeedDialOptions> = {}) =>
  createSpeedDialController({ id: "s", ...options });

describe("speed dial: a press outside", () => {
  it("asks `onInteractOutside` once before closing, and stays open when it refuses", () => {
    const controller = dial({ defaultOpen: true });
    const asked = vi.fn();
    controller.interactOutside({}, asked);
    expect(asked).toHaveBeenCalledTimes(1);
    expect(controller.isOpen()).toBe(false);

    controller.open();
    const event: WeiUIEvent = { defaultPrevented: false };
    event.preventDefault = () => {
      event.defaultPrevented = true;
    };
    controller.interactOutside(event, (each) => each.preventDefault?.());
    expect(controller.isOpen()).toBe(true);
  });
});

describe("speed dial: opening and closing", () => {
  it("opens and closes on a click of the trigger, and says so to the owner", () => {
    const onOpenChange = vi.fn();
    const controller = dial({ onOpenChange });
    controller.getTriggerProps().listeners?.click?.({});
    expect(controller.isOpen()).toBe(true);
    controller.getTriggerProps().listeners?.click?.({});
    expect(controller.isOpen()).toBe(false);
    expect(onOpenChange.mock.calls).toEqual([[true], [false]]);
  });

  it("closes on a press outside, and on an action, which hands focus back to the trigger", () => {
    const { actions, trigger } = page(2);
    const controller = dial({ defaultOpen: true });
    controller.interactOutside();
    expect(controller.isOpen()).toBe(false);

    controller.open();
    controller.getActionProps(1, "Edit").listeners?.click?.({ currentTarget: actions[1] });
    expect(controller.isOpen()).toBe(false);
    expect(trigger.focus).toHaveBeenCalledTimes(1);
  });

  it("shows the owner's value and only asks, when the owner holds it", () => {
    const onOpenChange = vi.fn();
    const controller = dial({ open: () => false, onOpenChange });
    controller.getTriggerProps().listeners?.click?.({});
    expect(onOpenChange).toHaveBeenCalledWith(true);
    expect(controller.isOpen()).toBe(false);
  });
});

describe("speed dial: on hover", () => {
  it("opens while the pointer is on it, and closes after a grace period once it leaves", () => {
    const clock = manualClock();
    const controller = dial({ trigger: "hover", scheduler: clock.scheduler });
    const root = () => controller.getRootProps().listeners ?? {};
    root().pointerenter?.({});
    expect(controller.isOpen()).toBe(true);
    root().pointerleave?.({});
    clock.advance(199);
    expect(controller.isOpen()).toBe(true);
    clock.advance(1);
    expect(controller.isOpen()).toBe(false);
  });

  it("stays open when the pointer comes back within the grace period", () => {
    const clock = manualClock();
    const controller = dial({ trigger: "hover", closeDelay: 100, scheduler: clock.scheduler });
    const root = () => controller.getRootProps().listeners ?? {};
    root().pointerenter?.({});
    root().pointerleave?.({});
    clock.advance(50);
    root().pointerenter?.({});
    clock.advance(500);
    expect(controller.isOpen()).toBe(true);
  });

  it("gives the pressed trigger focus where the browser's press gave it none", () => {
    const { trigger } = page(2);
    const controller = createSpeedDialController({ id: "d" });
    const pressed = { ...trigger, ownerDocument: { activeElement: null as unknown } };
    controller.getTriggerProps().listeners?.click?.({ currentTarget: pressed });
    expect(pressed.focus).toHaveBeenCalledTimes(1);
    expect(controller.isOpen()).toBe(true);
    // Already on it: left alone.
    pressed.ownerDocument.activeElement = pressed;
    controller.getTriggerProps().listeners?.click?.({ currentTarget: pressed });
    expect(pressed.focus).toHaveBeenCalledTimes(1);
  });

  it("ignores the pointer, and the trigger ignores clicks, as the owner's mode says", () => {
    let mode: "click" | "hover" = "click";
    const controller = dial({ trigger: () => mode });
    controller.getRootProps().listeners?.pointerenter?.({});
    expect(controller.isOpen()).toBe(false);
    mode = "hover";
    controller.getTriggerProps().listeners?.click?.({});
    expect(controller.isOpen()).toBe(false);
    expect(controller.getRootProps().attributes?.["data-trigger"]).toBe("hover");
  });

  it("calls off a waiting close when the runtime lets the dial go", () => {
    const clock = manualClock();
    const onOpenChange = vi.fn();
    const controller = dial({ trigger: "hover", scheduler: clock.scheduler, onOpenChange });
    controller.getRootProps().listeners?.pointerenter?.({});
    controller.getRootProps().listeners?.pointerleave?.({});
    controller.cancelPending();
    clock.advance(1000);
    expect(onOpenChange.mock.calls).toEqual([[true]]);
  });
});

describe("speed dial: keyboard", () => {
  it("opens from the trigger on Enter, Space or an arrow, and enters the menu once it shows", () => {
    for (const name of ["Enter", " ", "ArrowDown", "ArrowUp"]) {
      const { trigger, menu, actions } = page(2);
      const controller = dial();
      const pressed = key(name, trigger);
      controller.getTriggerProps().listeners?.keydown?.(pressed);
      expect(pressed.preventDefault).toHaveBeenCalled();
      expect(controller.isOpen()).toBe(true);
      controller.menuShown(menu);
      // ArrowUp enters on the last action, as a menu button's does; the rest on the first.
      const entered = name === "ArrowUp" ? actions[1] : actions[0];
      expect(entered?.focus).toHaveBeenCalledTimes(1);
      // Only the opening the keyboard asked for moves focus.
      controller.menuShown(menu);
      expect(entered?.focus).toHaveBeenCalledTimes(1);
    }
  });

  it("moves into the open menu on its last action from the trigger on ArrowUp", () => {
    const { trigger, actions } = page(2);
    const controller = dial({ defaultOpen: true });
    controller.getTriggerProps().listeners?.keydown?.(key("ArrowUp", trigger));
    expect(actions[1]?.focus).toHaveBeenCalledTimes(1);
  });

  it("leaves focus alone when the menu shows after a click", () => {
    const { menu, actions } = page(2);
    const controller = dial();
    controller.getTriggerProps().listeners?.click?.({});
    controller.menuShown(menu);
    expect(actions[0]?.focus).not.toHaveBeenCalled();
  });

  it("moves into the open menu from the trigger, and closes it on Escape", () => {
    const { trigger, actions } = page(2);
    const controller = dial({ defaultOpen: true });
    controller.getTriggerProps().listeners?.keydown?.(key("ArrowDown", trigger));
    expect(actions[0]?.focus).toHaveBeenCalledTimes(1);
    const dismissed = key("Escape", trigger);
    controller.getTriggerProps().listeners?.keydown?.(dismissed);
    expect(dismissed.preventDefault).toHaveBeenCalled();
    expect(controller.isOpen()).toBe(false);
    // Closed, Escape is not the dial's to take.
    const again = key("Escape", trigger);
    controller.getTriggerProps().listeners?.keydown?.(again);
    expect(again.preventDefault).not.toHaveBeenCalled();
  });

  it("walks the actions with the arrows, Home and End, and wraps around", () => {
    const { actions } = page(3);
    const [first, second, third] = actions;
    const controller = dial({ defaultOpen: true });
    const press = (name: string, on: unknown) =>
      controller.getActionProps(0, "x").listeners?.keydown?.(key(name, on));
    press("ArrowDown", first);
    expect(second?.focus).toHaveBeenCalledTimes(1);
    press("ArrowDown", third);
    expect(first?.focus).toHaveBeenCalledTimes(1);
    press("ArrowUp", first);
    expect(third?.focus).toHaveBeenCalledTimes(1);
    press("Home", third);
    expect(first?.focus).toHaveBeenCalledTimes(2);
    press("End", first);
    expect(third?.focus).toHaveBeenCalledTimes(2);
  });

  it("makes the menu one tab stop: the focused action holds it, and the arrows move it", () => {
    const controller = dial({ defaultOpen: true });
    const tabindexes = () =>
      [0, 1, 2].map((i) => controller.getActionProps(i, "x").attributes?.tabindex);
    expect(tabindexes()).toEqual([0, -1, -1]);
    const set = (value: string[]) => (name: string, v: string) => {
      if (name === "tabindex") value.push(v);
    };
    const seen: string[][] = [[], [], []];
    const { actions } = page(3);
    actions.forEach((action, i) => {
      (action as { setAttribute?: unknown }).setAttribute = set(seen[i] as string[]);
    });
    controller.getActionProps(2, "x").listeners?.focus?.({ currentTarget: actions[2] });
    expect(tabindexes()).toEqual([-1, -1, 0]);
    expect(seen.map((values) => values[values.length - 1])).toEqual(["-1", "-1", "0"]);
    controller.close();
    expect(tabindexes()).toEqual([0, -1, -1]);
  });

  it("takes the arrows even from a lone action, and leaves other keys alone", () => {
    const { actions } = page(1);
    const controller = dial({ defaultOpen: true });
    const down = key("ArrowDown", actions[0]);
    controller.getActionProps(0, "x").listeners?.keydown?.(down);
    expect(down.preventDefault).toHaveBeenCalled();
    const tab = key("Tab", actions[0]);
    controller.getActionProps(0, "x").listeners?.keydown?.(tab);
    expect(tab.preventDefault).not.toHaveBeenCalled();
  });

  it("closes from an action on Escape, and hands focus back to the trigger", () => {
    const { actions, trigger } = page(2);
    const controller = dial({ defaultOpen: true });
    controller.getActionProps(1, "x").listeners?.keydown?.(key("Escape", actions[1]));
    expect(controller.isOpen()).toBe(false);
    expect(trigger.focus).toHaveBeenCalledTimes(1);
  });
});

describe("speed dial: parts and relationships", () => {
  it("opens its menu on the side its actions fly out to", () => {
    expect(["up", "down", "left", "right"].map((each) => speedDialMenuSide(each as "up"))).toEqual([
      "top",
      "bottom",
      "left",
      "right",
    ]);
  });

  it("names the dial and its menu, and the trigger says what it will do", () => {
    const controller = dial({ label: "Compose", direction: "left" });
    expect(controller.getRootProps().attributes).toMatchObject({
      "data-wui-component": "speed-dial",
      "data-part": "root",
      "data-state": "closed",
      "data-direction": "left",
      "data-trigger": "click",
      role: "group",
      "aria-label": "Compose",
    });
    const closed = controller.getTriggerProps().attributes;
    expect(closed).toMatchObject({
      type: "button",
      "aria-haspopup": "menu",
      "aria-expanded": false,
      "aria-label": "Open actions",
    });
    expect(closed?.["aria-controls"]).toBeUndefined();
    expect(closed?.["data-open"]).toBeUndefined();

    controller.open();
    const menu = controller.getMenuProps().attributes;
    expect(menu).toMatchObject({ role: "menu", "aria-label": "Compose", hidden: false });
    expect(controller.getTriggerProps().attributes).toMatchObject({
      "aria-expanded": true,
      "aria-controls": menu?.id,
      "aria-label": "Close actions",
      "data-open": "",
    });
  });

  it("gives each action its name, its place, and the place for the stylesheet", () => {
    const action = dial().getActionProps(2, "Share");
    expect(action.attributes).toMatchObject({
      "data-part": "action",
      type: "button",
      role: "menuitem",
      "aria-label": "Share",
      "data-tooltip": "Share",
      "data-index": 2,
    });
    expect(action.style).toEqual({ "--wui-speed-dial-index": 2 });
  });
});
