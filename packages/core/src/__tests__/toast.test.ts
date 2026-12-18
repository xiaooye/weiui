import { describe, expect, it, vi } from "vitest";
import {
  createToastController,
  createToasterController,
  createToastQueue,
  type PageToast,
  type ToastEntry,
  type ToastOptions,
  toast,
  toastQueue,
  toastWords,
} from "../index";

/** A clock and timers a test moves by hand. */
function fakeTime() {
  let time = 0;
  const timers = new Set<{ at: number; callback: () => void }>();
  const schedule = vi.fn((callback: () => void, ms: number) => {
    const timer = { at: time + ms, callback };
    timers.add(timer);
    return () => timers.delete(timer);
  });
  const advance = (ms: number) => {
    time += ms;
    for (const timer of [...timers].sort((a, b) => a.at - b.at)) {
      if (timer.at > time) continue;
      timers.delete(timer);
      timer.callback();
    }
  };
  return { schedule, advance, now: () => time, pending: () => timers.size };
}

interface Note extends ToastEntry {
  title: string;
}

describe("toast queue", () => {
  it("adds toasts with their own IDs and a default duration, oldest first", () => {
    const queue = createToastQueue<Note>();
    const first = queue.add({ title: "A" });
    const second = queue.add({ title: "B", duration: 1000 });
    expect(first).not.toBe(second);
    expect(queue.getToasts()).toEqual([
      { id: first, title: "A", duration: 5000 },
      { id: second, title: "B", duration: 1000 },
    ]);
    expect(createToastQueue<Note>({ idPrefix: "n", defaultDuration: 10 }).add({ title: "C" })).toBe(
      "n-1",
    );
  });

  it("updates, dismisses one, and dismisses all, telling subscribers each time", () => {
    const queue = createToastQueue<Note>();
    const listener = vi.fn();
    queue.subscribe(listener);
    const id = queue.add({ title: "A" });
    queue.add({ title: "B" });
    queue.update(id, { title: "A2" });
    expect(queue.getToasts()[0]?.title).toBe("A2");
    queue.dismiss(id);
    expect(queue.getToasts().map((toast) => toast.title)).toEqual(["B"]);
    queue.dismissAll();
    expect(queue.getToasts()).toEqual([]);
    expect(listener).toHaveBeenCalledTimes(5);
  });

  it("keeps the same array until something changes", () => {
    const queue = createToastQueue<Note>();
    queue.add({ title: "A" });
    expect(queue.getToasts()).toBe(queue.getToasts());
  });

  it("drops the oldest past its limit", () => {
    let limit = 2;
    const queue = createToastQueue<Note>({ limit: () => limit });
    queue.add({ title: "A" });
    queue.add({ title: "B" });
    queue.add({ title: "C" });
    expect(queue.getToasts().map((toast) => toast.title)).toEqual(["B", "C"]);
    limit = 1;
    queue.add({ title: "D" });
    expect(queue.getToasts().map((toast) => toast.title)).toEqual(["D"]);
  });

  it("dismisses a toast later, through its scheduler", () => {
    const time = fakeTime();
    const queue = createToastQueue<Note>({ scheduler: time.schedule });
    const id = queue.add({ title: "A" });
    const keep = queue.add({ title: "B" });
    queue.dismissAfter(id, 4000);
    queue.dismissAfter(keep, 4000)();
    time.advance(3999);
    expect(queue.getToasts()).toHaveLength(2);
    time.advance(1);
    expect(queue.getToasts().map((toast) => toast.id)).toEqual([keep]);
  });
});

describe("the page's toasts", () => {
  it("toast() and its variants add to the page's queue; dismiss takes one or all away", () => {
    toast.dismiss();
    const saved = toast("Saved", { description: "Stored." });
    toast.success("Done");
    toast.destructive("Failed");
    const warned = toast.warning("Careful", { duration: 100 });
    expect(toastQueue.getToasts().map(({ title, variant }) => [title, variant])).toEqual([
      ["Saved", "default"],
      ["Done", "success"],
      ["Failed", "destructive"],
      ["Careful", "warning"],
    ]);
    expect(toastQueue.getToasts()[0]).toMatchObject({ id: saved, description: "Stored." });
    expect(toastQueue.getToasts()[3]?.duration).toBe(100);
    toast.dismiss(warned);
    expect(toastQueue.getToasts()).toHaveLength(3);
    toast.dismiss();
    expect(toastQueue.getToasts()).toEqual([]);
  });

  it("toast.promise says loading until the promise settles, then its outcome", async () => {
    vi.useFakeTimers();
    try {
      toast.dismiss();
      let finish: (value: number) => void = () => {};
      const waited = toast.promise(new Promise<number>((resolve) => (finish = resolve)), {
        loading: "Saving",
        success: (value: number) => `Saved ${value}`,
        error: "Failed",
      });
      expect(toastQueue.getToasts()[0]).toMatchObject({
        title: "Saving",
        variant: "loading",
        duration: 0,
      });
      finish(3);
      await waited;
      expect(toastQueue.getToasts()[0]).toMatchObject({ title: "Saved 3", variant: "success" });
      vi.advanceTimersByTime(4000);
      expect(toastQueue.getToasts()).toEqual([]);
      const failed = toast.promise(Promise.reject(new Error("no")), {
        loading: "Saving",
        success: "Saved",
        error: (error: unknown) => `Failed: ${(error as Error).message}`,
      });
      await failed.catch(() => {});
      expect(toastQueue.getToasts()[0]).toMatchObject({
        title: "Failed: no",
        variant: "destructive",
      });
      vi.advanceTimersByTime(6000);
      expect(toastQueue.getToasts()).toEqual([]);
    } finally {
      vi.useRealTimers();
    }
  });

  it("a toast's words are what its title and description read", () => {
    const part = (name: string, textContent: string) => ({
      textContent,
      focus() {},
      querySelectorAll: () => [],
      closest: (): unknown => root,
      name,
    });
    const parts = [part("title", "Saved"), part("description", " Stored. ")];
    const root = {
      focus() {},
      closest: () => null,
      querySelectorAll: (selector: string) =>
        parts.filter((each) => selector.includes(`"${each.name}"`)),
    };
    expect(toastWords(root)).toBe("Saved Stored.");
    parts.pop();
    expect(toastWords(root)).toBe("Saved");
    expect(toastWords(null)).toBe("");
  });

  it("a toaster shows the page's queue, or its own, with each toast's place", () => {
    const queue = createToastQueue<PageToast<unknown>>();
    const toaster = createToasterController({ queue });
    const heard = vi.fn();
    const stop = toaster.subscribe(heard);
    const first = queue.add({ title: "A", variant: "default" });
    const second = queue.add({ title: "B", variant: "success" });
    expect(heard).toHaveBeenCalledTimes(2);
    expect(toaster.getState().toasts.map((each) => each.title)).toEqual(["A", "B"]);
    expect(toaster.getToasts()).toBe(toaster.getState().toasts);
    // One snapshot until something changes.
    expect(toaster.getState()).toBe(toaster.getState());
    expect(toaster.getPlacement(first)).toEqual({ index: 0, total: 2, expanded: false });
    toaster.getViewportProps().listeners?.mouseenter?.({});
    expect(toaster.getPlacement(second)).toEqual({ index: 1, total: 2, expanded: true });
    toaster.dismissalOf(first)();
    expect(toaster.getToasts().map((each) => each.id)).toEqual([second]);
    toaster.dismiss(second);
    expect(toaster.getToasts()).toEqual([]);
    stop();
    queue.add({ title: "C", variant: "default" });
    expect(heard).toHaveBeenCalledTimes(5);

    toast.dismiss();
    const page = createToasterController();
    toast("On the page");
    expect(page.getToasts().map((each) => each.title)).toEqual(["On the page"]);
    toast.dismiss();
  });
});

describe("toaster", () => {
  it("is a named region at its position, spread out while the pointer is over it", () => {
    const toaster = createToasterController({ position: "top-left" });
    const props = () => toaster.getViewportProps();
    expect(props().attributes).toMatchObject({
      role: "region",
      "aria-label": "Notifications",
      "data-position": "top-left",
      "data-expanded": undefined,
    });
    props().listeners?.mouseenter?.({});
    expect(toaster.getState().expanded).toBe(true);
    expect(props().attributes?.["data-expanded"]).toBe("");
    props().listeners?.mouseleave?.({});
    expect(toaster.getState().expanded).toBe(false);
    expect(createToasterController().getViewportProps().attributes?.["data-position"]).toBe(
      "bottom-right",
    );
  });

  it("says each polite toast through its announcer, a live region on the page before the toast", () => {
    const toaster = createToasterController();
    expect(toaster.getAnnouncerProps().attributes).toMatchObject({
      "data-wui-component": "toast",
      "data-part": "announcer",
      "aria-live": "polite",
      "aria-atomic": "true",
    });
    // No role: the toasts are the region's statuses; this only speaks for them.
    expect(toaster.getAnnouncerProps().attributes?.role).toBeUndefined();
    expect(toaster.getState().announcement).toBe("");
    toaster.announce("  Saved   Your changes are stored. ");
    expect(toaster.getState().announcement).toBe("Saved Your changes are stored.");
    // The same words again still change what it holds, so that they are said again.
    const again = toaster.announce("Saved Your changes are stored.");
    expect(toaster.getState().announcement).toBe("Saved Your changes are stored.\u00a0");
    toaster.announce("");
    expect(toaster.getState().announcement).toBe("Saved Your changes are stored.\u00a0");
    // Taken back as its toast goes, unless another toast's words are said by then.
    again();
    expect(toaster.getState().announcement).toBe("");
    const first = toaster.announce("First");
    toaster.announce("Second");
    first();
    expect(toaster.getState().announcement).toBe("Second");
  });
});

function shown(options: Partial<ToastOptions> = {}) {
  const time = fakeTime();
  const onDismiss = vi.fn();
  const toast = createToastController({
    duration: 1000,
    onDismiss,
    scheduler: time.schedule,
    now: time.now,
    ...options,
  });
  const listeners = () => toast.getRootProps({ index: 0, total: 1, expanded: false }).listeners;
  return { toast, time, onDismiss, listeners };
}

describe("toast: timer", () => {
  it("asks to go when its time runs out, once shown", () => {
    const { toast, time, onDismiss } = shown();
    time.advance(5000);
    expect(onDismiss).not.toHaveBeenCalled();
    toast.start();
    time.advance(999);
    expect(onDismiss).not.toHaveBeenCalled();
    time.advance(1);
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it("stays without a duration, and stops when no longer shown", () => {
    const persistent = shown({ duration: 0 });
    persistent.toast.start();
    expect(persistent.time.pending()).toBe(0);
    const gone = shown();
    gone.toast.start();
    gone.toast.stop();
    gone.time.advance(2000);
    expect(gone.onDismiss).not.toHaveBeenCalled();
  });

  it("starts afresh with a new duration", () => {
    const { toast, time, onDismiss } = shown({ duration: 0 });
    toast.start();
    toast.start(4000);
    time.advance(4000);
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it("stands still while the pointer is over it, then runs on with the time left", () => {
    const { toast, time, onDismiss, listeners } = shown();
    toast.start();
    time.advance(600);
    listeners()?.mouseenter?.({});
    expect(toast.getState().paused).toBe(true);
    expect(toast.getRootProps({ index: 0, total: 1, expanded: false }).attributes).toMatchObject({
      "data-paused": "",
      "data-state": "paused",
    });
    time.advance(10_000);
    expect(onDismiss).not.toHaveBeenCalled();
    listeners()?.mouseleave?.({});
    expect(toast.getState().paused).toBe(false);
    time.advance(399);
    expect(onDismiss).not.toHaveBeenCalled();
    time.advance(1);
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it("stands still while focus is in it, and while either pointer or focus stays", () => {
    const { toast, time, onDismiss, listeners } = shown();
    toast.start();
    time.advance(500);
    const inside = {};
    const root = { contains: (node: unknown) => node === inside };
    listeners()?.focusin?.({});
    listeners()?.mouseenter?.({});
    listeners()?.mouseleave?.({});
    // Focus moving within the toast keeps it still.
    const within = { currentTarget: root, relatedTarget: inside };
    const away = { currentTarget: root, relatedTarget: null };
    listeners()?.focusout?.(within);
    time.advance(10_000);
    expect(onDismiss).not.toHaveBeenCalled();
    listeners()?.focusout?.(away);
    time.advance(500);
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it("does not stand still before its timer ever ran", () => {
    const { toast, listeners } = shown({ duration: 0 });
    toast.start();
    listeners()?.mouseenter?.({});
    expect(toast.getState().paused).toBe(false);
  });
});

describe("toast: swipe", () => {
  const pointer = (type: string, x: number, y: number, timeStamp: number) => ({
    type,
    pointerId: 1,
    pointerType: "touch",
    button: 0,
    clientX: x,
    clientY: y,
    timeStamp,
    currentTarget: { setPointerCapture: vi.fn(), releasePointerCapture: vi.fn() },
  });

  it("goes when swiped far enough in any direction, and follows the pointer meanwhile", () => {
    const { toast, onDismiss, listeners } = shown();
    listeners()?.pointerdown?.(pointer("down", 100, 100, 0));
    listeners()?.pointermove?.(pointer("move", 100, 160, 500));
    expect(toast.getState().offset).toEqual({ x: 0, y: 60 });
    const props = toast.getRootProps({ index: 0, total: 1, expanded: true });
    expect(props.attributes?.["data-dragging"]).toBe("");
    expect(props.style).toMatchObject({ transform: "translate(0px, 60px)", "z-index": 200 });
    listeners()?.pointerup?.(pointer("up", 100, 160, 600));
    expect(toast.getState().offset).toBeNull();
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it("goes on a quick flick, and stays on a tap or a slow short drag", () => {
    const flick = shown();
    flick.listeners()?.pointerdown?.(pointer("down", 0, 0, 0));
    flick.listeners()?.pointermove?.(pointer("move", 20, 0, 10));
    flick.listeners()?.pointerup?.(pointer("up", 20, 0, 10));
    expect(flick.onDismiss).toHaveBeenCalledTimes(1);

    const slow = shown();
    slow.listeners()?.pointerdown?.(pointer("down", 0, 0, 0));
    slow.listeners()?.pointermove?.(pointer("move", 20, 0, 1000));
    slow.listeners()?.pointerup?.(pointer("up", 20, 0, 1000));
    const tap = shown();
    tap.listeners()?.pointerdown?.(pointer("down", 0, 0, 0));
    tap.listeners()?.pointerup?.(pointer("up", 0, 0, 5));
    expect(slow.onDismiss).not.toHaveBeenCalled();
    expect(tap.onDismiss).not.toHaveBeenCalled();
  });

  it("takes the pointer only once a press moves, so a click on its close button lands there", () => {
    const { onDismiss, listeners } = shown();
    const down = pointer("down", 0, 0, 0);
    listeners()?.pointerdown?.(down);
    listeners()?.pointerup?.({ ...pointer("up", 0, 0, 5), currentTarget: down.currentTarget });
    expect(down.currentTarget.setPointerCapture).not.toHaveBeenCalled();
    expect(onDismiss).not.toHaveBeenCalled();
    const drag = shown();
    const target = pointer("down", 0, 0, 0).currentTarget;
    drag.listeners()?.pointerdown?.({ ...pointer("down", 0, 0, 0), currentTarget: target });
    drag.listeners()?.pointermove?.({ ...pointer("move", 0, 40, 400), currentTarget: target });
    expect(target.setPointerCapture).toHaveBeenCalledWith(1);
  });

  it("cannot be swiped by a secondary mouse button, nor when less motion is asked for", () => {
    const right = shown();
    const secondary = { ...pointer("down", 0, 0, 0), pointerType: "mouse", button: 2 };
    right.listeners()?.pointerdown?.(secondary);
    right.listeners()?.pointermove?.(pointer("move", 100, 0, 10));
    expect(right.toast.getState().offset).toBeNull();
    const calm = shown({ reducedMotion: () => true });
    calm.listeners()?.pointerdown?.(pointer("down", 0, 0, 0));
    calm.listeners()?.pointermove?.(pointer("move", 100, 0, 10));
    calm.listeners()?.pointerup?.(pointer("up", 100, 0, 10));
    expect(calm.onDismiss).not.toHaveBeenCalled();
  });
});

describe("toast: parts", () => {
  it("interrupts as an alert when urgent: an error or a warning", () => {
    const { toast } = shown({ urgent: true });
    const root = toast.getRootProps({ index: 0, total: 1, expanded: false });
    expect(root.attributes?.role).toBe("alert");
    expect(root.attributes).not.toHaveProperty("aria-live");
  });

  it("waits its turn as a status, and stacks the older ones behind the newest", () => {
    const { toast } = shown();
    const front = toast.getRootProps({ index: 2, total: 3, expanded: false });
    expect(front.attributes?.role).toBe("status");
    // Added already holding its words, it would not be read: the toaster's announcer says them.
    expect(front.attributes?.["aria-live"]).toBe("off");
    expect(front.style).toEqual({
      transform: "translateY(0px) scale(1)",
      opacity: 1,
      "z-index": 100,
    });
    expect(toast.getRootProps({ index: 0, total: 3, expanded: false }).style).toEqual({
      transform: "translateY(-8px) scale(0.92)",
      opacity: 1,
      "z-index": 98,
    });
    expect(toast.getRootProps({ index: 0, total: 3, expanded: true }).style).toBeUndefined();
  });

  it("runs the action, then goes; the close button goes", () => {
    const { toast, onDismiss } = shown();
    const onAction = vi.fn();
    toast.getActionProps(onAction).listeners?.click?.({});
    expect(onAction).toHaveBeenCalledTimes(1);
    expect(onDismiss).toHaveBeenCalledTimes(1);
    const close = toast.getCloseProps();
    expect(close.attributes).toMatchObject({ type: "button", "aria-label": "Close notification" });
    close.listeners?.click?.({});
    expect(onDismiss).toHaveBeenCalledTimes(2);
  });
});
