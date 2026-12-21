import { afterEach, describe, expect, it, vi } from "vitest";
import {
  applyScrollInstruction,
  createMessageListController,
  type MessageListOptions,
  scrollMetricsOf,
} from "../../ai";
import { resetDiagnostics } from "../../diagnostics";
import { recordingAnnouncer } from "./helpers";

function setup(options: Partial<MessageListOptions> = {}) {
  const { announcer, said } = recordingAnnouncer();
  const state = { count: 5, moreHistory: true, loading: false };
  const controller = createMessageListController({
    id: "log",
    count: () => state.count,
    moreHistory: () => state.moreHistory,
    loadingHistory: () => state.loading,
    announcer,
    ...options,
  });
  controller.sync();
  return { controller, said, state };
}

/** Metrics of a 400 px tall view onto 2000 px of messages. */
const at = (distanceFromEnd: number, scrollHeight = 2000) => ({
  distanceFromEnd,
  scrollHeight,
  clientHeight: 400,
});

afterEach(() => {
  resetDiagnostics();
  vi.restoreAllMocks();
});

describe("createMessageListController: parts", () => {
  it("the scroller is a named log that is not live, busy while history loads, no Tab stop", () => {
    const { controller, state } = setup();
    expect(controller.getScrollerProps().attributes).toMatchObject({
      role: "log",
      tabindex: -1,
      "aria-live": "off",
      "aria-label": "Conversation",
    });
    state.loading = true;
    expect(controller.getScrollerProps().attributes?.["aria-busy"]).toBe("true");
    const labelled = setup({ labelledBy: "title", label: "ignored" });
    expect(labelled.controller.getScrollerProps().attributes).toMatchObject({
      "aria-labelledby": "title",
      "aria-label": undefined,
    });
  });

  it("each message carries its position; the newest is the one Tab stop", () => {
    const { controller, state } = setup();
    expect(controller.getItemProps(4).attributes).toEqual({
      "aria-posinset": 5,
      "aria-setsize": -1,
      tabindex: 0,
    });
    expect(controller.getItemProps(0).attributes?.tabindex).toBe(-1);
    state.moreHistory = false;
    expect(controller.getItemProps(0).attributes?.["aria-setsize"]).toBe(5);
    expect(setup({ total: 40 }).controller.getItemProps(0).attributes?.["aria-setsize"]).toBe(40);
  });

  it("history status says loading, then the start of the conversation", () => {
    const { controller, state } = setup();
    expect(controller.getHistoryStatusProps().attributes?.role).toBe("status");
    expect(controller.getHistoryStatusText()).toBe("");
    state.loading = true;
    expect(controller.getHistoryStatusText()).toBe("Loading earlier messages");
    state.loading = false;
    state.moreHistory = false;
    expect(controller.getHistoryStatusText()).toBe("Start of conversation");
  });

  it("the jump button is hidden while stuck and names the unseen count", () => {
    const { controller } = setup();
    expect(controller.getJumpToLatestProps().attributes?.hidden).toBe(true);
    controller.intent("toward-start");
    controller.messageAppended("assistant");
    controller.messageAppended("assistant");
    expect(controller.getJumpToLatestProps().attributes?.hidden).toBe(false);
    expect(controller.getJumpToLatestLabel()).toBe("Jump to latest, 2 new messages");
    controller.jumpToLatest();
    expect(controller.getJumpToLatestLabel()).toBe("Jump to latest");
  });

  it("reports WUI201 when the label is emptied", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    setup({ label: "" });
    expect(warn.mock.calls.flat().join(" ")).toContain("WUI201");
  });
});

describe("createMessageListController: sticking to the end", () => {
  it("starts stuck; scrolling away past the threshold releases, coming back re-sticks", () => {
    const onStuckChange = vi.fn();
    const { controller } = setup({ onStuckChange });
    expect(controller.getState().stuck).toBe(true);
    controller.scrolled(at(30));
    expect(controller.getState().stuck).toBe(true);
    controller.scrolled(at(200));
    expect(controller.getState().stuck).toBe(false);
    expect(controller.getRootProps().attributes?.["data-state"]).toBe("released");
    controller.scrolled(at(10));
    expect(controller.getState().stuck).toBe(true);
    expect(onStuckChange.mock.calls).toEqual([[false], [true]]);
  });

  it("the user's intent to scroll up releases at once, before any scroll event", () => {
    const { controller } = setup();
    controller.intent("toward-start");
    expect(controller.getState().stuck).toBe(false);
    // The stream grows meanwhile: Core does not pull the view back to the end.
    controller.resized(at(0, 2000));
    expect(controller.resized(at(0, 2100))).toEqual({ distanceFromEnd: 100 });
  });

  it("stuck: growth keeps the view at the end", () => {
    const { controller } = setup();
    controller.resized(at(0, 2000));
    expect(controller.resized(at(0, 2100))).toBeNull();
    expect(controller.resized(at(60, 2160))).toEqual({ distanceFromEnd: 0 });
    // Core's own scroll landing is not the user scrolling away.
    controller.scrolled(at(0, 2160));
    expect(controller.getState().stuck).toBe(true);
  });

  it("released: growth at the end keeps the text being read in place", () => {
    const { controller } = setup();
    controller.resized(at(0, 2000));
    controller.scrolled(at(500, 2000));
    expect(controller.resized(at(500, 2080))).toEqual({ distanceFromEnd: 580 });
    controller.scrolled(at(580, 2080));
    expect(controller.getState().stuck).toBe(false);
    expect(controller.resized(at(580, 2120))).toEqual({ distanceFromEnd: 620 });
  });

  it("a user scroll during Core's instruction wins", () => {
    const { controller } = setup();
    controller.resized(at(0, 2000));
    controller.scrolled(at(500, 2000));
    controller.resized(at(500, 2080));
    // The user scrolls elsewhere before Core's instruction lands.
    controller.scrolled(at(900, 2080));
    expect(controller.getState().stuck).toBe(false);
    expect(controller.resized(at(900, 2100))).toEqual({ distanceFromEnd: 920 });
  });

  it("history added at the start needs no compensation", () => {
    const { controller } = setup();
    controller.resized(at(0, 2000));
    controller.scrolled(at(1200, 2000));
    controller.prepending();
    expect(controller.resized(at(1200, 3000))).toBeNull();
  });

  it("the history status and the history it loads move nothing, the page resized before sync too", () => {
    const { controller, state } = setup();
    controller.resized(at(0, 2000));
    controller.scrolled(at(1600, 2000));
    // The status appears at the start: rendered, resized, then synced.
    state.loading = true;
    expect(controller.resized(at(1600, 2034))).toBeNull();
    controller.sync();
    // History arrives and the status changes in one render, measured before the sync again.
    state.loading = false;
    state.count = 7;
    expect(controller.resized(at(1600, 2160))).toBeNull();
    controller.sync();
    // Growth at the end after that is the end's: the text being read keeps its place.
    expect(controller.resized(at(1600, 2200))).toEqual({ distanceFromEnd: 1640 });
  });

  describe("a change at the start moves nothing, whichever of sync and resized comes first", () => {
    type Order = "sync first" | "resized first";
    /**
     * Released 1600 px from the end of 2000 px; `observed` hands Core the scroller, as every
     * runtime does, so `sync` can read the height itself.
     */
    function reading(observed: boolean) {
      const setup_ = setup();
      const scroller = { scrollTop: -1600, scrollHeight: 2000, clientHeight: 400 };
      if (observed) setup_.controller.observe(scroller);
      else setup_.controller.resized(at(1600, 2000));
      // The reader scrolls up there (stuck at first, the list had put the scroller at the end).
      scroller.scrollTop = -1600;
      setup_.controller.scrolled(at(1600, 2000));
      /** The page renders at `height` with the state set; the binding syncs and measures. */
      const render = (order: Order, height: number) => {
        scroller.scrollHeight = height;
        const measure = () => setup_.controller.resized(at(1600, height));
        if (order === "sync first") {
          setup_.controller.sync();
          return measure();
        }
        const instruction = measure();
        setup_.controller.sync();
        return instruction;
      };
      return { ...setup_, render };
    }

    for (const observed of [true, false])
      for (const order of ["sync first", "resized first"] as const) {
        const how = `${order}${observed ? "" : ", not observed"}`;

        it(`the loading status appears, then history arrives (${how})`, () => {
          const { controller, state, render } = reading(observed);
          state.loading = true;
          expect(render(order, 2034)).toBeNull();
          state.loading = false;
          state.count = 7;
          state.moreHistory = false;
          expect(render(order, 2160)).toBeNull();
          // Growth at the end after that is the end's: the text being read keeps its place.
          expect(controller.resized(at(1600, 2200))).toEqual({ distanceFromEnd: 1640 });
        });

        it(`the loading status goes when loading fails, more still to load (${how})`, () => {
          const { controller, state, render } = reading(observed);
          state.loading = true;
          expect(render(order, 2034)).toBeNull();
          state.loading = false;
          expect(controller.getHistoryStatusText()).toBe("");
          expect(render(order, 2000)).toBeNull();
          expect(controller.resized(at(1600, 2040))).toEqual({ distanceFromEnd: 1640 });
        });

        it(`the loading status becomes the start of the conversation, nothing loaded (${how})`, () => {
          const { controller, state, render } = reading(observed);
          state.loading = true;
          expect(render(order, 2034)).toBeNull();
          state.loading = false;
          state.moreHistory = false;
          // A status as tall as the one it replaces: the page's height does not change.
          expect(render(order, 2034)).toBeNull();
          expect(controller.resized(at(1600, 2074))).toEqual({ distanceFromEnd: 1640 });
        });
      }

    it("observed: a status swapped for one as tall, which no resize reports, is not the end's growth", () => {
      const { controller, state, render } = reading(true);
      state.loading = true;
      expect(render("sync first", 2034)).toBeNull();
      // Loading ends with nothing more: synced, never resized (the height stayed 2034).
      state.loading = false;
      state.moreHistory = false;
      controller.sync();
      // The next growth is a reply streaming at the end: the text being read keeps its place.
      expect(controller.resized(at(1600, 2074))).toEqual({ distanceFromEnd: 1640 });
    });

    it("the start of the conversation shown with no sync at all moves nothing", () => {
      const { controller, state } = reading(true);
      // `moreHistory` alone is not what a binding syncs on: only the resize sees it.
      state.moreHistory = false;
      expect(controller.resized(at(1600, 2034))).toBeNull();
      expect(controller.resized(at(1600, 2074))).toEqual({ distanceFromEnd: 1640 });
    });
  });

  it("jump to latest: sticks, clears unseen, glides unless motion is reduced", () => {
    const onStuckChange = vi.fn();
    let reduced = false;
    const { controller } = setup({ onStuckChange, reducedMotion: () => reduced });
    controller.scrolled(at(800));
    controller.messageAppended("assistant");
    expect(controller.jumpToLatest()).toEqual({ distanceFromEnd: 0, behavior: "smooth" });
    expect(controller.getState()).toEqual({ stuck: true, unseen: 0, activeIndex: 4 });
    // The glide passes through every distance on its way: none of it releases.
    controller.scrolled(at(600));
    controller.scrolled(at(200));
    expect(controller.getState().stuck).toBe(true);
    controller.scrolled(at(0));
    controller.scrolled(at(800));
    reduced = true;
    expect(controller.jumpToLatest().behavior).toBe("auto");
    expect(onStuckChange.mock.calls).toEqual([[false], [true], [false], [true]]);
  });

  it("sending your own message sticks; others while released count as unseen", () => {
    const { controller } = setup();
    controller.scrolled(at(800));
    controller.messageAppended("assistant");
    expect(controller.getState().unseen).toBe(1);
    controller.messageAppended("user");
    expect(controller.getState()).toMatchObject({ stuck: true, unseen: 0 });
  });
});

describe("createMessageListController: history", () => {
  it("asks for history once per approach to the start", () => {
    const onLoadHistory = vi.fn();
    const { controller, state } = setup({ onLoadHistory });
    controller.scrolled(at(1300));
    expect(onLoadHistory).toHaveBeenCalledTimes(1);
    controller.scrolled(at(1400));
    expect(onLoadHistory).toHaveBeenCalledTimes(1);
    controller.scrolled(at(500));
    controller.scrolled(at(1500));
    expect(onLoadHistory).toHaveBeenCalledTimes(2);
    state.loading = true;
    controller.scrolled(at(500));
    controller.scrolled(at(1500));
    expect(onLoadHistory).toHaveBeenCalledTimes(2);
    state.moreHistory = false;
    state.loading = false;
    controller.scrolled(at(500));
    controller.scrolled(at(1500));
    expect(onLoadHistory).toHaveBeenCalledTimes(2);
  });

  it("history that arrives is announced and keeps the active message", () => {
    const { controller, state, said } = setup();
    controller.focusMessage(2);
    state.loading = true;
    controller.sync();
    state.count = 8;
    state.loading = false;
    controller.sync();
    expect(said).toEqual(["polite/status: 3 earlier messages loaded"]);
    expect(controller.getState().activeIndex).toBe(5);
    state.count = 9;
    state.loading = true;
    controller.sync();
    state.count = 10;
    state.loading = false;
    controller.sync();
    expect(said[1]).toBe("polite/status: 1 earlier message loaded");
  });

  it("a message appended at the end arrived live; one added by history did not", () => {
    const { controller, state } = setup();
    expect(controller.arrival(5)).toBe(true);
    expect(controller.arrival(2)).toBe(false);
    state.loading = true;
    controller.sync();
    expect(controller.arrival(5)).toBe(false);
    const fresh = createMessageListController({ id: "x", count: 3 });
    expect(fresh.arrival(3)).toBe(false);
  });

  it("a message asked about after the sync that counted it still arrived live, once", () => {
    const { controller, state } = setup();
    state.count = 6;
    controller.sync();
    expect(controller.arrival(5)).toBe(true);
    expect(controller.arrival(5)).toBe(false);
    expect(controller.arrival(4)).toBe(false);
  });

  it("reports WUI202 for one message ID registered twice", () => {
    const { controller } = setup();
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const first = controller.register("m1");
    controller.register("m2");
    expect(warn).not.toHaveBeenCalled();
    controller.register("m1");
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("WUI202"));
    first();
  });

  it("observe: measures the scroller at once and carries out the instruction", () => {
    const { controller } = setup();
    const scroller = { scrollTop: -300, scrollHeight: 2000, clientHeight: 400 };
    const stop = controller.observe(scroller);
    expect(scroller.scrollTop).toBe(-0);
    stop();
  });

  it("the newest message stays the Tab stop as messages arrive", () => {
    const { controller, state } = setup();
    state.count = 6;
    controller.sync();
    expect(controller.getState().activeIndex).toBe(5);
  });
});

describe("createMessageListController: keyboard (APG feed)", () => {
  /** A stand-in for the rendered list: messages found by `aria-posinset`, focus recorded. */
  function page() {
    const focused: number[] = [];
    const root = {
      closest: () => root,
      querySelectorAll: (selector: string) => {
        const index = Number(/aria-posinset="(\d+)"/.exec(selector)?.[1]);
        return [
          {
            closest: () => root,
            querySelectorAll: () => [],
            focus: () => focused.push(index - 1),
          },
        ];
      },
      focus: () => {},
    };
    return { root, focused };
  }
  const key = (key: string, extra: Record<string, unknown> = {}, target?: unknown) => {
    const event = {
      key,
      defaultPrevented: false,
      preventDefault() {
        event.defaultPrevented = true;
      },
      currentTarget: undefined as unknown,
      target: target as unknown,
      ...extra,
    };
    return event;
  };

  it("Page Down / Page Up move between messages; Home / End to the first and last", () => {
    const onRequestVisible = vi.fn();
    const { controller } = setup({ onRequestVisible });
    const { root, focused } = page();
    const press = (index: number, name: string) => {
      const event = key(name);
      event.currentTarget = root;
      event.target = root;
      controller.getItemProps(index).listeners?.keydown?.(event);
      return event;
    };
    expect(press(4, "PageUp").defaultPrevented).toBe(true);
    expect(controller.getState().activeIndex).toBe(3);
    press(3, "PageDown");
    press(4, "Home");
    press(0, "End");
    expect(focused).toEqual([3, 4, 0, 4]);
    expect(onRequestVisible.mock.calls.map(([index]) => index)).toEqual([3, 4, 0, 4]);
  });

  it("Ctrl+End and Ctrl+Home leave the list; keys in a field are the field's", () => {
    const onLeave = vi.fn();
    const { controller } = setup({ onLeave });
    const { root } = page();
    const end = key("End", { ctrlKey: true });
    end.currentTarget = root;
    controller.getItemProps(4).listeners?.keydown?.(end);
    const home = key("Home", { metaKey: true });
    home.currentTarget = root;
    controller.getItemProps(4).listeners?.keydown?.(home);
    expect(onLeave.mock.calls).toEqual([["after"], ["before"]]);
    const inField = key("PageUp", {}, { localName: "textarea" });
    inField.currentTarget = root;
    controller.getItemProps(4).listeners?.keydown?.(inField);
    expect(inField.defaultPrevented).toBe(false);
  });

  it("Home and End inside a message, not on it, are left to the browser", () => {
    const { controller } = setup();
    const { root } = page();
    const event = key("Home", {}, { localName: "button" });
    event.currentTarget = root;
    controller.getItemProps(4).listeners?.keydown?.(event);
    expect(event.defaultPrevented).toBe(false);
  });

  it("wheel up, a finger dragging down and PageUp in the scroller release", () => {
    const listeners = setup().controller.getScrollerProps().listeners ?? {};
    const check = (fire: (controller: ReturnType<typeof setup>["controller"]) => void) => {
      const { controller } = setup();
      fire(controller);
      return controller.getState().stuck;
    };
    expect(Object.keys(listeners).sort()).toEqual(
      ["focusin", "focusout", "keydown", "scroll", "touchmove", "touchstart", "wheel"].sort(),
    );
    expect(check((c) => c.getScrollerProps().listeners?.wheel?.({ deltaY: -40 } as never))).toBe(
      false,
    );
    expect(
      check((c) => {
        const scroller = c.getScrollerProps().listeners;
        scroller?.touchstart?.({ touches: [{ clientY: 100 }] } as never);
        scroller?.touchmove?.({ touches: [{ clientY: 140 }] } as never);
      }),
    ).toBe(false);
    expect(
      check((c) => c.getScrollerProps().listeners?.keydown?.({ key: "PageUp" } as never)),
    ).toBe(false);
    expect(check((c) => c.getScrollerProps().listeners?.wheel?.({ deltaY: 40 } as never))).toBe(
      true,
    );
  });
});

describe("scroll helpers", () => {
  it("read a reversed scroller and put it where an instruction says", () => {
    expect(scrollMetricsOf({ scrollTop: -120, scrollHeight: 900, clientHeight: 300 })).toEqual({
      distanceFromEnd: 120,
      scrollHeight: 900,
      clientHeight: 300,
    });
    const element = { scrollTop: -120 };
    applyScrollInstruction(element, { distanceFromEnd: 0 });
    expect(element.scrollTop === 0).toBe(true);
    const scrollTo = vi.fn();
    applyScrollInstruction({ scrollTop: 0, scrollTo }, { distanceFromEnd: 40, behavior: "smooth" });
    expect(scrollTo).toHaveBeenCalledWith({ top: -40, behavior: "smooth" });
  });
});
