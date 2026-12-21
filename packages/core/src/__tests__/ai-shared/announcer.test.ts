import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  ANNOUNCE_DELAY,
  type Announcer,
  announceThrough,
  createAnnouncer,
  type Scheduler,
} from "../../ai";
import { resetDiagnostics } from "../../diagnostics";

/** A clock a test moves by hand. */
function fakeClock() {
  let time = 0;
  const timers = new Set<{ at: number; callback: () => void }>();
  const scheduler: Scheduler = (callback, ms) => {
    const timer = { at: time + ms, callback };
    timers.add(timer);
    return () => timers.delete(timer);
  };
  const advance = (ms: number) => {
    const end = time + ms;
    for (;;) {
      const next = [...timers].filter((t) => t.at <= end).sort((a, b) => a.at - b.at)[0];
      if (next === undefined) break;
      time = next.at;
      timers.delete(next);
      next.callback();
    }
    time = end;
  };
  return { scheduler, advance, pending: () => timers.size };
}

/** Every text a region held, in order, as a screen reader would be handed it. */
function record(announcer: Announcer) {
  const heard: string[] = [];
  let last = announcer.getState();
  announcer.subscribe((state) => {
    if (state.polite !== last.polite && state.polite !== "") heard.push(`polite: ${state.polite}`);
    if (state.assertive !== last.assertive && state.assertive !== "")
      heard.push(`assertive: ${state.assertive}`);
    last = state;
  });
  return heard;
}

describe("createAnnouncer", () => {
  it("starts with both regions empty, and touches no timer until it speaks", () => {
    const schedule = vi.fn<Scheduler>(() => () => {});
    const announcer = createAnnouncer({ scheduler: schedule });
    expect(announcer.getState()).toEqual({ polite: "", assertive: "" });
    expect(schedule).not.toHaveBeenCalled();
  });

  it("marks its two regions", () => {
    const announcer = createAnnouncer();
    expect(announcer.getPoliteProps().attributes).toEqual({
      "data-wui-component": "announcer",
      "data-part": "polite",
      role: "status",
      "aria-live": "polite",
      "aria-atomic": "true",
    });
    expect(announcer.getAssertiveProps().attributes).toMatchObject({
      "data-wui-component": "announcer",
      "data-part": "assertive",
      role: "alert",
    });
  });

  it("writes an announcement 100 ms after emptying the region", () => {
    const clock = fakeClock();
    const announcer = createAnnouncer({ scheduler: clock.scheduler });
    announcer.announce("Responding");
    expect(announcer.getState().polite).toBe("");
    clock.advance(ANNOUNCE_DELAY - 1);
    expect(announcer.getState().polite).toBe("");
    clock.advance(1);
    expect(announcer.getState().polite).toBe("Responding");
  });

  it("joins what is said in one batch with a space, content before status", () => {
    const clock = fakeClock();
    const announcer = createAnnouncer({ scheduler: clock.scheduler });
    announcer.announce("Response complete");
    announcer.announce("The answer is 42.", { kind: "content" });
    announcer.announce("Copied", { kind: "status" });
    announcer.announce("It is even.", { kind: "content" });
    clock.advance(ANNOUNCE_DELAY);
    expect(announcer.getState().polite).toBe(
      "The answer is 42. It is even. Response complete Copied",
    );
  });

  it("says the same text twice when it is announced twice", () => {
    const clock = fakeClock();
    const announcer = createAnnouncer({ scheduler: clock.scheduler });
    const heard = record(announcer);
    announcer.announce("Copied");
    clock.advance(ANNOUNCE_DELAY);
    announcer.announce("Copied");
    expect(announcer.getState().polite).toBe("");
    clock.advance(ANNOUNCE_DELAY);
    expect(heard).toEqual(["polite: Copied", "polite: Copied"]);
  });

  it("keeps polite and assertive apart, each in its own region and batch", () => {
    const clock = fakeClock();
    const announcer = createAnnouncer({ scheduler: clock.scheduler });
    const heard = record(announcer);
    announcer.announce("Responding");
    announcer.announce("Response failed: timeout", { priority: "assertive" });
    clock.advance(ANNOUNCE_DELAY);
    expect(announcer.getState()).toEqual({
      polite: "Responding",
      assertive: "Response failed: timeout",
    });
    expect(heard).toEqual(["polite: Responding", "assertive: Response failed: timeout"]);
  });

  it("empties a region after clearAfter, and a new batch starts the wait again", () => {
    const clock = fakeClock();
    const announcer = createAnnouncer({ scheduler: clock.scheduler });
    announcer.announce("Responding");
    clock.advance(ANNOUNCE_DELAY + 6999);
    expect(announcer.getState().polite).toBe("Responding");
    clock.advance(1);
    expect(announcer.getState().polite).toBe("");

    announcer.announce("One");
    clock.advance(ANNOUNCE_DELAY + 5000);
    announcer.announce("Two");
    clock.advance(ANNOUNCE_DELAY + 6000);
    expect(announcer.getState().polite).toBe("Two");
    expect(clock.pending()).toBe(1);
  });

  it("keeps text with clearAfter 0", () => {
    const clock = fakeClock();
    const announcer = createAnnouncer({ scheduler: clock.scheduler, clearAfter: 0 });
    announcer.announce("Kept");
    clock.advance(60_000);
    expect(announcer.getState().polite).toBe("Kept");
    expect(clock.pending()).toBe(0);
  });

  it("ignores blank text", () => {
    const clock = fakeClock();
    const announcer = createAnnouncer({ scheduler: clock.scheduler });
    announcer.announce("   ");
    expect(clock.pending()).toBe(0);
  });

  it("clear() empties both regions and drops what was waiting", () => {
    const clock = fakeClock();
    const announcer = createAnnouncer({ scheduler: clock.scheduler });
    announcer.announce("Shown");
    clock.advance(ANNOUNCE_DELAY);
    announcer.announce("Waiting", { priority: "assertive" });
    announcer.clear();
    expect(announcer.getState()).toEqual({ polite: "", assertive: "" });
    expect(clock.pending()).toBe(0);
    clock.advance(10_000);
    expect(announcer.getState()).toEqual({ polite: "", assertive: "" });
  });

  it("uses the page's timers, looked up when it speaks", () => {
    vi.useFakeTimers();
    try {
      const announcer = createAnnouncer();
      announcer.announce("Later");
      vi.advanceTimersByTime(ANNOUNCE_DELAY);
      expect(announcer.getState().polite).toBe("Later");
      announcer.clear();
    } finally {
      vi.useRealTimers();
    }
  });
});

describe("announceThrough", () => {
  beforeEach(() => resetDiagnostics());
  afterEach(() => vi.restoreAllMocks());

  it("speaks through the announcer it is given", () => {
    const clock = fakeClock();
    const announcer = createAnnouncer({ scheduler: clock.scheduler });
    announceThrough(announcer, "ToolCall", "search failed");
    clock.advance(ANNOUNCE_DELAY);
    expect(announcer.getState().polite).toBe("search failed");
  });

  it("reports WUI208 and stays silent with no announcer", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    announceThrough(undefined, "ToolCall", "search failed");
    expect(warn).toHaveBeenCalledTimes(1);
    expect(String(warn.mock.calls[0]?.[0])).toMatch(/^\[WeiUI WUI208\] ToolCall has something/);
  });
});
