import { describe, expect, it, vi } from "vitest";
import {
  createDrawerController,
  createSwipeDismissController,
  type DrawerSide,
  type SwipePointerEvent,
} from "../index";

/** The drawer's content, as far as a drag reads it: it may capture the pointer. */
function element() {
  return { setPointerCapture: vi.fn(), releasePointerCapture: vi.fn() };
}

/**
 * Drags from `from` to `to` (client coordinates) over `ms` milliseconds, as one pointer, through
 * the listeners the props give at each step — as a runtime that renders them afresh would.
 */
function drag(
  props: () => { listeners?: Readonly<Record<string, (event: SwipePointerEvent) => void>> },
  from: [number, number],
  to: [number, number],
  options: { ms?: number; pointerType?: string; button?: number; target?: unknown } = {},
) {
  const target = options.target ?? element();
  const base = {
    pointerId: 1,
    pointerType: options.pointerType ?? "touch",
    button: options.button ?? 0,
    currentTarget: target,
  };
  props().listeners?.pointerdown?.({ ...base, clientX: from[0], clientY: from[1], timeStamp: 0 });
  const at = { ...base, clientX: to[0], clientY: to[1], timeStamp: options.ms ?? 500 };
  props().listeners?.pointermove?.(at);
  props().listeners?.pointerup?.(at);
  return target;
}

const drawer = (side: DrawerSide = "right", extra: { swipeable?: () => boolean } = {}) => {
  const onOpenChange = vi.fn();
  const controller = createDrawerController({
    id: "dr",
    defaultOpen: true,
    side,
    onOpenChange,
    ...extra,
  });
  return { controller, onOpenChange, content: () => controller.getContentProps() };
};

describe("drawer: parts", () => {
  it("is a modal dialog named after itself, with no title or description of its own", () => {
    const { controller } = drawer("left");
    const content = controller.getContentProps().attributes;
    expect(content).toMatchObject({
      "data-wui-component": "drawer",
      "data-part": "content",
      "data-state": "open",
      "data-side": "left",
      role: "dialog",
      "aria-modal": true,
      id: "dr-content",
    });
    expect(content).not.toHaveProperty("aria-labelledby");
    expect(content).not.toHaveProperty("aria-describedby");
    expect(controller.getTriggerProps().attributes).toMatchObject({
      "data-wui-component": "drawer",
      "aria-haspopup": "dialog",
    });
    expect(controller.getOverlayProps().attributes?.["data-part"]).toBe("overlay");
  });

  it("comes in from the right unless told otherwise, and reads the owner's side when asked", () => {
    expect(createDrawerController({ id: "dr" }).getSide()).toBe("right");
    let side: DrawerSide = "top";
    const controller = createDrawerController({ id: "dr", side: () => side });
    expect(controller.getSide()).toBe("top");
    side = "bottom";
    expect(controller.getContentProps().attributes?.["data-side"]).toBe("bottom");
  });

  it("closes on Escape, as any dialog", () => {
    const { controller, onOpenChange } = drawer();
    controller.getContentProps().listeners?.keydown?.({ key: "Escape", preventDefault: vi.fn() });
    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(controller.getContentProps().attributes?.["data-state"]).toBe("closed");
  });
});

describe("drawer: not modal", () => {
  it("is modal by default; with `modal: false` it does not say so, and its owner can change its mind", () => {
    expect(createDrawerController({ id: "dr" }).isModal()).toBe(true);
    let modal = false;
    const controller = createDrawerController({ id: "dr", defaultOpen: true, modal: () => modal });
    expect(controller.isModal()).toBe(false);
    expect(controller.getContentProps().attributes?.["aria-modal"]).toBeUndefined();
    expect(controller.getContentProps().attributes?.role).toBe("dialog");
    modal = true;
    expect(controller.getContentProps().attributes?.["aria-modal"]).toBe(true);
  });

  it("still closes on Escape and on a press outside", () => {
    const controller = createDrawerController({ id: "dr", defaultOpen: true, modal: false });
    controller.getContentProps().listeners?.keydown?.({ key: "Escape", preventDefault: vi.fn() });
    expect(controller.isOpen()).toBe(false);
    controller.open();
    controller.interactOutside({});
    expect(controller.isOpen()).toBe(false);
  });
});

describe("drawer: drag to dismiss", () => {
  it("is dismissed when dragged 50px or more toward its edge", () => {
    const { controller, onOpenChange, content } = drawer("right");
    drag(content, [100, 50], [160, 50]);
    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(controller.isOpen()).toBe(false);
  });

  it("is not dismissed by a short, slow drag, nor by a tap", () => {
    const { onOpenChange, content } = drawer("right");
    drag(content, [100, 50], [130, 50], { ms: 1000 });
    drag(content, [100, 50], [103, 50], { ms: 1 });
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it("is dismissed by a flick: fast, over a little distance", () => {
    const { onOpenChange, content } = drawer("right");
    drag(content, [100, 50], [120, 50], { ms: 20 });
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("ignores a drag away from its edge, and along the other axis", () => {
    const { onOpenChange, content } = drawer("right");
    drag(content, [200, 50], [50, 50]);
    drag(content, [100, 50], [100, 300]);
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it("follows each side's own edge and axis", () => {
    const cases: [DrawerSide, [number, number]][] = [
      ["left", [40, 100]],
      ["top", [100, 40]],
      ["bottom", [100, 160]],
    ];
    for (const [side, to] of cases) {
      const { onOpenChange, content } = drawer(side);
      drag(content, [100, 100], to);
      expect(onOpenChange).toHaveBeenCalledWith(false);
    }
  });

  it("shows the drag while it lasts, never past where the drawer rests", () => {
    const { controller, content } = drawer("bottom");
    const listener = vi.fn();
    controller.subscribe(listener);
    const target = element();
    const at = (clientY: number) => ({ pointerId: 7, clientX: 0, clientY, currentTarget: target });
    content().listeners?.pointerdown?.(at(100));
    expect(target.setPointerCapture).not.toHaveBeenCalled();

    content().listeners?.pointermove?.(at(130));
    expect(target.setPointerCapture).toHaveBeenCalledWith(7);
    expect(content().style).toEqual({ transform: "translateY(30px)" });
    expect(controller.getState()).toEqual({
      open: true,
      dragOffset: 30,
      snap: undefined,
      wide: false,
    });
    expect(listener).toHaveBeenLastCalledWith({
      open: true,
      dragOffset: 30,
      snap: undefined,
      wide: false,
    });

    content().listeners?.pointermove?.(at(60));
    expect(controller.getState().dragOffset).toBe(0);
    expect(content().style).toBeUndefined();

    content().listeners?.pointercancel?.(at(60));
    expect(target.releasePointerCapture).toHaveBeenCalledWith(7);
    expect(controller.isOpen()).toBe(true);
  });

  it("leaves a press that does not move a press: the pointer is not taken, so its click lands where it was", () => {
    const { onOpenChange, content } = drawer("bottom");
    const target = element();
    const at = (clientY: number) => ({ pointerId: 7, clientX: 0, clientY, currentTarget: target });
    content().listeners?.pointerdown?.(at(100));
    content().listeners?.pointermove?.(at(101));
    content().listeners?.pointerup?.(at(101));
    expect(target.setPointerCapture).not.toHaveBeenCalled();
    expect(target.releasePointerCapture).not.toHaveBeenCalled();
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it("keeps one snapshot of its state until something changes", () => {
    const { controller, content } = drawer("right");
    const first = controller.getState();
    expect(controller.getState()).toBe(first);
    drag(content, [0, 0], [10, 0], { ms: 1000 });
    expect(controller.getState()).toBe(first);
    controller.close();
    expect(controller.getState()).not.toBe(first);
    expect(controller.getState()).toEqual({
      open: false,
      dragOffset: 0,
      snap: undefined,
      wide: false,
    });
  });

  it("does not start while closed, while not swipeable, or with a mouse's other buttons", () => {
    let swipeable = false;
    const { controller, onOpenChange, content } = drawer("right", { swipeable: () => swipeable });
    drag(content, [100, 50], [200, 50]);
    swipeable = true;
    drag(content, [100, 50], [200, 50], { pointerType: "mouse", button: 2 });
    expect(onOpenChange).not.toHaveBeenCalled();

    controller.close();
    onOpenChange.mockClear();
    const target = drag(content, [100, 50], [200, 50]);
    expect(onOpenChange).not.toHaveBeenCalled();
    expect((target as ReturnType<typeof element>).setPointerCapture).not.toHaveBeenCalled();
  });

  it("follows one pointer only, and does without pointer capture where there is none", () => {
    const { onOpenChange, content } = drawer("right");
    const send = (name: string, event: SwipePointerEvent) => content().listeners?.[name]?.(event);
    send("pointerdown", { pointerId: 1, clientX: 0, clientY: 0, currentTarget: {} });
    send("pointerup", { pointerId: 2, clientX: 0, clientY: 0 });
    expect(onOpenChange).not.toHaveBeenCalled();
    send("pointermove", { pointerId: 1, clientX: 80, clientY: 0 });
    send("pointerup", { pointerId: 1, clientX: 80, clientY: 0 });
    expect(onOpenChange).toHaveBeenCalledTimes(1);
  });
});

describe("swipe to dismiss, on its own", () => {
  it("asks whether it may start, and dismisses through its owner", () => {
    const onDismiss = vi.fn();
    let enabled = true;
    const swipe = createSwipeDismissController({
      side: "left",
      enabled: () => enabled,
      onDismiss,
    });
    drag(() => swipe.getSwipeProps(), [100, 0], [20, 0]);
    expect(onDismiss).toHaveBeenCalledTimes(1);
    enabled = false;
    drag(() => swipe.getSwipeProps(), [100, 0], [20, 0]);
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it("survives an element that refuses to capture the pointer", () => {
    const onDismiss = vi.fn();
    const swipe = createSwipeDismissController({ side: "top", onDismiss });
    const refusing = {
      setPointerCapture: () => {
        throw new Error("NotFoundError");
      },
      releasePointerCapture: () => {
        throw new Error("NotFoundError");
      },
    };
    drag(() => swipe.getSwipeProps(), [0, 100], [0, 0], { target: refusing });
    expect(onDismiss).toHaveBeenCalled();
  });
});

describe("drawer: logical sides", () => {
  const rtl = (element: unknown) => (element === rtlElement ? "rtl" : "ltr");
  const rtlElement = element();

  it("reports `start` and `end` as given", () => {
    expect(drawer("start").controller.getSide()).toBe("start");
    expect(drawer("end").controller.getContentProps().attributes?.["data-side"]).toBe("end");
  });

  it("dismisses toward the start edge: the left in left to right, the right in right to left", () => {
    let result = drawer("start");
    drag(result.content, [100, 100], [40, 100]);
    expect(result.onOpenChange).toHaveBeenCalledWith(false);

    const onOpenChange = vi.fn();
    const controller = createDrawerController({
      id: "dr",
      defaultOpen: true,
      side: "start",
      direction: rtl,
      onOpenChange,
    });
    drag(() => controller.getContentProps(), [100, 100], [40, 100], { target: rtlElement });
    expect(onOpenChange).not.toHaveBeenCalled();
    drag(() => controller.getContentProps(), [100, 100], [160, 100], { target: rtlElement });
    expect(onOpenChange).toHaveBeenCalledWith(false);

    result = drawer("end");
    drag(result.content, [100, 100], [160, 100]);
    expect(result.onOpenChange).toHaveBeenCalledWith(false);
  });
});
