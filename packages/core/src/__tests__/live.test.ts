import { describe, expect, it, vi } from "vitest";
import { announceOnPage, createLiveText, preparePageAnnouncer, sayInRegion } from "../index";

/** A scheduler whose frames come when the test says. */
function frames() {
  const waiting: (() => void)[] = [];
  return {
    schedule: (run: () => void) => {
      waiting.push(run);
      return () => {
        const at = waiting.indexOf(run);
        if (at >= 0) waiting.splice(at, 1);
      };
    },
    next: () => {
      for (const run of waiting.splice(0)) run();
    },
    get count() {
      return waiting.length;
    },
  };
}

describe("createLiveText", () => {
  it("empties a region added just now, and writes its words a frame later", () => {
    const clock = frames();
    const region = { textContent: "Loading…" };
    const live = createLiveText(region, { schedule: clock.schedule });
    expect(region.textContent).toBe("");
    live.say("Loading…");
    expect(region.textContent).toBe("");
    clock.next();
    expect(region.textContent).toBe("Loading…");
  });

  it("writes at once into a region that has been on the page since an earlier frame", () => {
    const clock = frames();
    const region = { textContent: "" };
    const live = createLiveText(region, { schedule: clock.schedule });
    clock.next();
    live.say("Saved");
    expect(region.textContent).toBe("Saved");
    const kept = { textContent: "" };
    createLiveText(kept, { ready: true, schedule: clock.schedule }).say("Now");
    expect(kept.textContent).toBe("Now");
    expect(clock.count).toBe(0);
  });

  it("empties the region for the same words said again, and writes them a frame later", () => {
    const clock = frames();
    const region = { textContent: "" };
    const live = createLiveText(region, { ready: true, schedule: clock.schedule });
    live.say("Saved");
    live.say("Saved");
    expect(region.textContent).toBe("");
    clock.next();
    expect(region.textContent).toBe("Saved");
    live.say("Stored");
    expect(region.textContent).toBe("Stored");
  });

  it("keeps only the last words asked before the frame, and none after it is disposed", () => {
    const clock = frames();
    const region = { textContent: "" };
    const live = createLiveText(region, { schedule: clock.schedule });
    live.say("One");
    live.say("Two");
    clock.next();
    expect(region.textContent).toBe("Two");

    const other = { textContent: "" };
    const stopped = createLiveText(other, { schedule: clock.schedule });
    stopped.say("Never");
    stopped.dispose();
    expect(clock.count).toBe(0);
    stopped.say("Still never");
    expect(other.textContent).toBe("");
  });
});

/** A document, as far as the page's regions need one. */
function fakeDocument() {
  const elements = new Map<string, FakeElement>();
  const appended: FakeElement[] = [];
  const removed: string[] = [];
  const document = {
    defaultView: null,
    getElementById: (id: string) => elements.get(id) ?? null,
    // The regions go into the element made for them, and that one into the body.
    createElement: () =>
      Object.assign(new FakeElement(), {
        appendChild: (element: FakeElement) => {
          appended.push(element);
          elements.set(element.id, element);
          element.remove = () => {
            removed.push(element.id);
            elements.delete(element.id);
          };
        },
      }),
    body: { appendChild: () => {} },
  };
  return { document: document as unknown as Document, appended, removed };
}

class FakeElement {
  id = "";
  className = "";
  textContent: string | null = "";
  attributes = new Map<string, string>();
  style = { setProperty: vi.fn() };
  remove = () => {};
  setAttribute(name: string, value: string) {
    this.attributes.set(name, value);
  }
  removeAttribute(name: string) {
    this.attributes.delete(name);
  }
}

describe("the page's own live regions", () => {
  it("are made once, empty and hidden from sight, a polite status and an assertive alert", () => {
    const { document, appended, removed } = fakeDocument();
    const first = preparePageAnnouncer(document);
    const second = preparePageAnnouncer(document);
    expect(appended.map((each) => each.id)).toEqual([
      "wui-live-region-polite",
      "wui-live-region-assertive",
    ]);
    const [polite, assertive] = appended;
    expect(polite?.attributes.get("role")).toBe("status");
    expect(polite?.attributes.get("aria-live")).toBe("polite");
    expect(assertive?.attributes.get("role")).toBe("alert");
    expect(polite?.className).toBe("wui-sr-only");
    expect(polite?.textContent).toBe("");
    // They leave the page once no component holds them.
    first();
    first();
    expect(removed).toEqual([]);
    second();
    expect(removed).toEqual(["wui-live-region-polite", "wui-live-region-assertive"]);
  });

  it("say words through a region already on the page at once", () => {
    vi.useFakeTimers();
    try {
      const { document, appended } = fakeDocument();
      announceOnPage(document, "Uploading");
      // Made just now: the words wait a frame.
      expect(appended[0]?.textContent).toBe("");
      vi.advanceTimersByTime(16);
      expect(appended[0]?.textContent).toBe("Uploading");
      announceOnPage(document, "Done", "assertive");
      vi.advanceTimersByTime(16);
      announceOnPage(document, "Failed", "assertive");
      expect(appended[1]?.textContent).toBe("Failed");
    } finally {
      vi.useRealTimers();
    }
  });
});

describe("sayInRegion", () => {
  it("says the words a frame after the region arrives, and not once stopped", () => {
    vi.useFakeTimers();
    try {
      const region = { textContent: "" };
      sayInRegion(region, "Loading…");
      expect(region.textContent).toBe("");
      vi.advanceTimersByTime(20);
      expect(region.textContent).toBe("Loading…");
      const other = { textContent: "" };
      const stop = sayInRegion(other, "Loading…");
      stop();
      vi.advanceTimersByTime(20);
      expect(other.textContent).toBe("");
      expect(() => sayInRegion(null, "x")()).not.toThrow();
    } finally {
      vi.useRealTimers();
    }
  });
});
