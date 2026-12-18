import { describe, expect, it, vi } from "vitest";
import {
  createTooltipController,
  createTooltipGroup,
  createTooltipGroupController,
  type TooltipOptions,
  type TooltipScheduler,
} from "../index";

/** A clock the test moves by hand: what is waiting, and for how long. */
function manualClock() {
  let now = 0;
  const waiting = new Set<{ at: number; run: () => void }>();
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
  return { scheduler, advance, waiting };
}

function tooltip(options: Partial<TooltipOptions> = {}) {
  const clock = manualClock();
  const onOpenChange = vi.fn();
  const controller = createTooltipController({
    id: "t",
    onOpenChange,
    scheduler: clock.scheduler,
    ...options,
  });
  const trigger = () => controller.getTriggerProps().listeners ?? {};
  return { controller, clock, onOpenChange, trigger };
}

describe("tooltip: hover and focus", () => {
  it("opens on hover or focus at once, and closes on leave or blur after the default close delay", () => {
    const { controller, clock, trigger, onOpenChange } = tooltip();
    trigger().pointerenter?.({});
    expect(controller.isOpen()).toBe(true);
    trigger().pointerleave?.({});
    clock.advance(149);
    expect(controller.isOpen()).toBe(true);
    clock.advance(1);
    expect(controller.isOpen()).toBe(false);
    trigger().focus?.({});
    expect(controller.isOpen()).toBe(true);
    trigger().blur?.({});
    clock.advance(150);
    expect(controller.isOpen()).toBe(false);
    expect(onOpenChange.mock.calls).toEqual([[true], [false], [true], [false]]);
  });

  it("stays while the pointer is on its content: hoverable (WCAG 1.4.13)", () => {
    const { controller, clock, trigger } = tooltip();
    const content = () => controller.getContentProps().listeners ?? {};
    trigger().pointerenter?.({});
    // Off the trigger, and onto the tooltip before the close delay is out.
    trigger().pointerleave?.({});
    clock.advance(100);
    content().pointerenter?.({});
    clock.advance(5000);
    expect(controller.isOpen()).toBe(true);
    // Leaving the tooltip closes it, after the same delay; back on the trigger keeps it.
    content().pointerleave?.({});
    clock.advance(100);
    trigger().pointerenter?.({});
    clock.advance(5000);
    expect(controller.isOpen()).toBe(true);
    trigger().pointerleave?.({});
    clock.advance(150);
    expect(controller.isOpen()).toBe(false);
  });

  it("waits out the open delay, and a leave before it calls the opening off", () => {
    const { controller, clock, trigger } = tooltip({ openDelay: 300 });
    trigger().pointerenter?.({});
    clock.advance(299);
    expect(controller.isOpen()).toBe(false);
    clock.advance(1);
    expect(controller.isOpen()).toBe(true);

    trigger().pointerleave?.({});
    trigger().pointerenter?.({});
    trigger().pointerleave?.({});
    clock.advance(1000);
    expect(controller.isOpen()).toBe(false);
  });

  it("does not restart, nor double, an opening already on its way", () => {
    const { controller, clock, trigger, onOpenChange } = tooltip({ openDelay: 300 });
    trigger().pointerenter?.({});
    clock.advance(200);
    trigger().focus?.({});
    expect(clock.waiting.size).toBe(1);
    clock.advance(100);
    expect(controller.isOpen()).toBe(true);
    expect(onOpenChange).toHaveBeenCalledTimes(1);
  });

  it("waits out the close delay, and coming back before it keeps the tooltip open", () => {
    const { controller, clock, trigger, onOpenChange } = tooltip({ closeDelay: 200 });
    trigger().pointerenter?.({});
    trigger().pointerleave?.({});
    clock.advance(100);
    expect(controller.isOpen()).toBe(true);
    trigger().pointerenter?.({});
    clock.advance(500);
    expect(controller.isOpen()).toBe(true);

    trigger().pointerleave?.({});
    clock.advance(200);
    expect(controller.isOpen()).toBe(false);
    expect(onOpenChange.mock.calls).toEqual([[true], [false]]);
  });

  it("reads the delays when it is asked, so the owner can change them", () => {
    let delay = 0;
    const { controller, clock, trigger } = tooltip({ openDelay: () => delay });
    delay = 100;
    trigger().focus?.({});
    expect(controller.isOpen()).toBe(false);
    clock.advance(100);
    expect(controller.isOpen()).toBe(true);
  });

  it("calls off whatever waits when the runtime lets the tooltip go", () => {
    const { controller, clock, trigger, onOpenChange } = tooltip({ openDelay: 100 });
    trigger().pointerenter?.({});
    controller.cancelPending();
    clock.advance(1000);
    expect(onOpenChange).not.toHaveBeenCalled();
  });
});

describe("tooltip: a group's skip delay", () => {
  it("opens the next tooltip without its delay within the window after one closed", () => {
    let time = 0;
    const group = createTooltipGroup({ skipDelayDuration: 300, now: () => time });
    const first = tooltip({ openDelay: 700, group });
    const second = tooltip({ openDelay: 700, group });
    first.trigger().pointerenter?.({});
    first.clock.advance(700);
    expect(first.controller.isOpen()).toBe(true);
    first.trigger().pointerleave?.({});
    first.clock.advance(150);
    time = 200;
    second.trigger().pointerenter?.({});
    expect(second.controller.isOpen()).toBe(true);
    // After the window, and with nothing open, the delay is back.
    second.trigger().pointerleave?.({});
    second.clock.advance(150);
    time = 200 + 300;
    second.trigger().pointerenter?.({});
    expect(second.controller.isOpen()).toBe(false);
    second.clock.advance(700);
    expect(second.controller.isOpen()).toBe(true);
  });

  it("does not skip anything for tooltips outside the group's history", () => {
    const group = createTooltipGroup({ now: () => 0 });
    const lone = tooltip({ openDelay: 500, group });
    lone.trigger().pointerenter?.({});
    expect(lone.controller.isOpen()).toBe(false);
  });
});

describe("tooltip: Escape", () => {
  it("hides it at once from the trigger, whatever the close delay", () => {
    const { controller, trigger } = tooltip({ closeDelay: 500 });
    trigger().focus?.({});
    trigger().keydown?.({ key: "Enter" });
    expect(controller.isOpen()).toBe(true);
    trigger().keydown?.({ key: "Escape" });
    expect(controller.isOpen()).toBe(false);
  });

  it("hides it from anywhere on the page, as the runtime reports the key", () => {
    const { controller, clock, trigger } = tooltip({ openDelay: 100 });
    trigger().pointerenter?.({});
    clock.advance(100);
    controller.documentKeyDown({ key: "a" });
    expect(controller.isOpen()).toBe(true);
    controller.documentKeyDown({ key: "Escape" });
    expect(controller.isOpen()).toBe(false);
  });

  it("calls off an opening that was waiting", () => {
    const { controller, clock, trigger } = tooltip({ openDelay: 100 });
    trigger().pointerenter?.({});
    trigger().keydown?.({ key: "Escape" });
    clock.advance(100);
    expect(controller.isOpen()).toBe(false);
  });
});

describe("tooltip: parts and relationships", () => {
  it("is described by the tooltip only while it shows", () => {
    const { controller, trigger } = tooltip();
    expect(controller.getTriggerProps().attributes?.["aria-describedby"]).toBeUndefined();
    expect(controller.getContentProps().attributes).toMatchObject({
      role: "tooltip",
      id: "t-content",
      hidden: true,
      "data-state": "closed",
    });
    trigger().focus?.({});
    expect(controller.getTriggerProps().attributes).toMatchObject({
      "data-wui-component": "tooltip",
      "data-part": "trigger",
      "data-state": "open",
      "aria-describedby": "t-content",
    });
    expect(controller.getContentProps().attributes?.hidden).toBe(false);
  });

  it("keeps the owner's own describing IDs, and adds its own to them while it shows", () => {
    const { controller, trigger } = tooltip();
    const own = { describedBy: "hint  error" };
    expect(controller.getTriggerProps(own).attributes?.["aria-describedby"]).toBe("hint error");
    trigger().focus?.({});
    expect(controller.getTriggerProps(own).attributes?.["aria-describedby"]).toBe(
      "hint error t-content",
    );
  });

  it("hides its arrow from assistive technology", () => {
    expect(tooltip().controller.getArrowProps().attributes).toMatchObject({
      "data-part": "arrow",
      "aria-hidden": true,
    });
  });
});

describe("tooltip: the page's timers", () => {
  it("are what it waits with when given no scheduler", () => {
    vi.useFakeTimers();
    try {
      const controller = createTooltipController({ id: "t", openDelay: 50 });
      controller.getTriggerProps().listeners?.focus?.({});
      vi.advanceTimersByTime(49);
      expect(controller.isOpen()).toBe(false);
      vi.advanceTimersByTime(1);
      expect(controller.isOpen()).toBe(true);
    } finally {
      vi.useRealTimers();
    }
  });
});

describe("createTooltipGroupController", () => {
  it("shows one tooltip at a time: the next one's opening closes the one still on its close delay", () => {
    vi.useFakeTimers();
    try {
      const group = createTooltipGroupController({ openDelay: 0, now: () => 0 });
      const first = createTooltipController({ id: "a", group });
      const second = createTooltipController({ id: "b", group });
      first.getTriggerProps().listeners?.pointerenter?.(new Event("pointerenter"));
      expect(first.isOpen()).toBe(true);
      // The pointer leaves the first (it stays for its close delay) and enters the second.
      first.getTriggerProps().listeners?.pointerleave?.(new Event("pointerleave"));
      expect(first.isOpen()).toBe(true);
      second.getTriggerProps().listeners?.pointerenter?.(new Event("pointerenter"));
      expect([first.isOpen(), second.isOpen()]).toEqual([false, true]);
      expect(group.getState().showing).toBe(1);
      vi.advanceTimersByTime(500);
      expect([first.isOpen(), second.isOpen()]).toEqual([false, true]);
    } finally {
      vi.useRealTimers();
    }
  });

  it("is a group: the delay is skipped while one shows, and just after", () => {
    let time = 0;
    const group = createTooltipGroupController({ skipDelayDuration: 300, now: () => time });
    expect(group.skipsDelay()).toBe(false);
    group.opened();
    expect(group.getState().showing).toBe(1);
    expect(group.skipsDelay()).toBe(true);
    group.closed();
    expect(group.getState().showing).toBe(0);
    time = 299;
    expect(group.skipsDelay()).toBe(true);
    time = 301;
    expect(group.skipsDelay()).toBe(false);
  });

  it("gives its tooltips its open delay, 700 by default, where they give none", () => {
    expect(createTooltipGroupController().openDelay()).toBe(700);
    const group = createTooltipGroupController({ openDelay: 200, now: () => 0 });
    const { controller, clock } = tooltip({ group });
    controller.open();
    clock.advance(199);
    expect(controller.isOpen()).toBe(false);
    clock.advance(1);
    expect(controller.isOpen()).toBe(true);
    expect(group.getState().showing).toBe(1);
  });

  it("leaves a tooltip's own delay in force", () => {
    const group = createTooltipGroupController({ openDelay: 200, now: () => 0 });
    const { controller, clock } = tooltip({ group, openDelay: 50 });
    controller.open();
    clock.advance(50);
    expect(controller.isOpen()).toBe(true);
  });

  it("a tooltip with no group and no delay opens at once", () => {
    const { controller } = tooltip({ openDelay: undefined });
    controller.open();
    expect(controller.isOpen()).toBe(true);
  });
});
