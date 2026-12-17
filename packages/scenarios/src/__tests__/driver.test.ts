/*
 * The driver's own tests, on plain DOM: what each capability dispatches, in what order, and what
 * it reads back. The scenarios trust these; a runtime's run then tests only its components.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createDomDriver, type Driver, type RuntimeAdapter } from "../driver";

/** Plain-DOM fixtures: each builds into the container and returns what it wants to tell the test. */
const builders: Record<string, (container: HTMLElement) => void> = {
  field: (container) => {
    container.innerHTML = '<label>Message <textarea id="field"></textarea></label>';
  },
  regions: (container) => {
    container.innerHTML =
      '<div data-wui-component="announcer" data-part="polite" role="status"></div>' +
      '<div data-wui-component="announcer" data-part="assertive" role="alert"></div>' +
      '<div role="status" id="other"></div>';
  },
  drop: (container) => {
    container.innerHTML = '<form id="accepts"></form><div id="refuses"></div>';
  },
  scroller: (container) => {
    container.innerHTML =
      '<div id="reversed" style="display: flex; flex-direction: column-reverse; overflow-y: auto"><div>Messages</div></div>' +
      '<div id="plain" style="overflow-y: auto"><div>Text</div></div>';
  },
};

/** An adapter with nothing to render through: the DOM is the runtime. */
function plainAdapter(clock = true): RuntimeAdapter {
  const adapter: RuntimeAdapter = {
    name: "plain",
    async mount(fixture, container) {
      const build = builders[fixture];
      if (build === undefined) throw new Error(`no fixture ${fixture}`);
      build(container);
      return () => {
        container.innerHTML = "";
      };
    },
    async settle(action) {
      await action();
      await Promise.resolve();
    },
  };
  // A runtime that has no clock leaves `advance` out, and is still an adapter.
  if (clock)
    adapter.advance = (ms) => {
      vi.advanceTimersByTime(ms);
    };
  return adapter;
}

const byId = <E extends Element = HTMLElement>(id: string) => {
  const element = document.getElementById(id);
  if (element === null) throw new Error(`no #${id}`);
  return element as unknown as E;
};

/** Every event of `types` that reaches `target`, as `type[:detail]`. */
function log(
  target: EventTarget,
  types: readonly string[],
  detail: (event: Event) => string = () => "",
) {
  const seen: string[] = [];
  for (const type of types)
    target.addEventListener(type, (event) => {
      const more = detail(event);
      seen.push(more === "" ? type : `${type}:${more}`);
    });
  return seen;
}

let t: Driver;
beforeEach(() => {
  // A clock that moves only when told; frames come at once, so the driver's `frame()` needs none.
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "setInterval", "clearInterval"] });
  vi.spyOn(window, "requestAnimationFrame").mockImplementation((callback) => {
    queueMicrotask(() => callback(0));
    return 0;
  });
  t = createDomDriver(plainAdapter());
});
afterEach(async () => {
  await t.cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("compose", () => {
  const describeEvent = (event: Event) => {
    if (event instanceof KeyboardEvent)
      return `${event.key}/${event.keyCode}/${event.isComposing ? "composing" : "done"}`;
    if (event instanceof InputEvent) return `${event.inputType}/${event.data}/${event.isComposing}`;
    return (event as CompositionEvent).data ?? "";
  };

  it("sends compositionstart, input, the committing keydown 229, then compositionend", async () => {
    await t.mount("field");
    const field = byId<HTMLTextAreaElement>("field");
    field.focus();
    const seen = log(
      field,
      ["compositionstart", "input", "keydown", "compositionend", "keyup"],
      describeEvent,
    );
    await t.compose("你好");
    expect(seen).toEqual([
      "compositionstart",
      "input:insertCompositionText/你好/true",
      "keydown:Enter/229/composing",
      "compositionend:你好",
    ]);
    expect(field.value).toBe("你好");
  });

  it("puts compositionend first, keydown not composing, in Safari's order", async () => {
    await t.mount("field");
    const field = byId<HTMLTextAreaElement>("field");
    field.focus();
    const seen = log(field, ["keydown", "compositionend"], describeEvent);
    await t.compose("日本", { endBeforeKeydown: true });
    expect(seen).toEqual(["compositionend:日本", "keydown:Enter/229/done"]);
    expect(field.value).toBe("日本");
  });
});

describe("paste", () => {
  it("pastes text into the focused field, as an input", async () => {
    await t.mount("field");
    const field = byId<HTMLTextAreaElement>("field");
    field.focus();
    const seen = log(field, ["paste", "input"], (event) =>
      event.type === "paste"
        ? ((event as ClipboardEvent).clipboardData?.getData("text/plain") ?? "")
        : (event as InputEvent).inputType,
    );
    await t.type("a");
    await t.paste("bc");
    expect(field.value).toBe("abc");
    expect(seen).toEqual(["input:insertText", "paste:bc", "input:insertFromPaste"]);
  });

  it("leaves the field alone when the paste is prevented", async () => {
    await t.mount("field");
    const field = byId<HTMLTextAreaElement>("field");
    field.focus();
    field.addEventListener("paste", (event) => event.preventDefault());
    await t.paste("ignored");
    expect(field.value).toBe("");
  });

  it("pastes files as the clipboard's files, and no text", async () => {
    await t.mount("field");
    const field = byId<HTMLTextAreaElement>("field");
    field.focus();
    let received: DataTransfer | null = null;
    field.addEventListener("paste", (event) => {
      received = (event as ClipboardEvent).clipboardData;
    });
    const file = new File(["x"], "notes.txt", { type: "text/plain" });
    await t.paste([file]);
    const transfer = received as DataTransfer | null;
    expect(transfer?.files.length).toBe(1);
    expect(transfer?.files.item(0)).toBe(file);
    expect(transfer?.items[0]?.getAsFile()).toBe(file);
    expect([...(transfer?.types ?? [])]).toEqual(["Files"]);
    expect(field.value).toBe("");
  });
});

describe("drop", () => {
  const files = [new File(["a"], "a.png", { type: "image/png" })];

  it("drops on a target that accepts the drag", async () => {
    await t.mount("drop");
    const target = byId("accepts");
    target.addEventListener("dragover", (event) => event.preventDefault());
    let dropped: FileList | undefined;
    target.addEventListener("drop", (event) => {
      dropped = (event as DragEvent).dataTransfer?.files;
    });
    const seen = log(target, ["dragenter", "dragover", "drop", "dragleave"]);
    await t.drop(target, files);
    expect(seen).toEqual(["dragenter", "dragover", "drop"]);
    expect(dropped?.[0]?.name).toBe("a.png");
  });

  it("leaves a target that does not accept it, without dropping", async () => {
    await t.mount("drop");
    const target = byId("refuses");
    const seen = log(target, ["dragenter", "dragover", "drop", "dragleave"]);
    await t.drop(target, files);
    expect(seen).toEqual(["dragenter", "dragover", "dragleave"]);
  });
});

describe("scrollTo", () => {
  it("puts a column-reverse scroller's end at scrollTop 0 and fires scroll", async () => {
    await t.mount("scroller");
    const scroller = byId("reversed");
    const seen = log(scroller, ["scroll"]);
    await t.scrollTo(scroller, 120);
    expect(scroller.scrollTop).toBe(-120);
    await t.scrollTo(scroller, 0);
    expect(scroller.scrollTop === 0).toBe(true);
    expect(seen).toEqual(["scroll", "scroll"]);
  });

  it("measures a plain scroller's distance from its end", async () => {
    await t.mount("scroller");
    const scroller = byId("plain");
    Object.defineProperty(scroller, "scrollHeight", { value: 1000 });
    Object.defineProperty(scroller, "clientHeight", { value: 300 });
    await t.scrollTo(scroller, 100);
    expect(scroller.scrollTop).toBe(600);
  });
});

describe("announcements", () => {
  const say = (part: "polite" | "assertive", text: string) => {
    const region = document.querySelector(`[data-part="${part}"]`);
    if (region === null) throw new Error("no region");
    region.textContent = text;
  };
  const flush = () => Promise.resolve();

  it("records what the announcer regions held, in order, each time it was written", async () => {
    await t.mount("regions");
    say("polite", "Responding");
    await flush();
    say("polite", "");
    await flush();
    say("polite", "Responding");
    await flush();
    say("assertive", "Response failed: timeout");
    await flush();
    say("polite", "Response complete");
    byId("other").textContent = "Not the announcer";
    expect(t.announcements()).toEqual([
      "Responding",
      "Responding",
      "Response failed: timeout",
      "Response complete",
    ]);
    expect(t.announcements({ priority: "assertive" })).toEqual(["Response failed: timeout"]);
    expect(t.announcements({ priority: "polite" })).toHaveLength(3);
  });

  it("starts again with each mount", async () => {
    await t.mount("regions");
    say("polite", "Old");
    expect(t.announcements()).toEqual(["Old"]);
    await t.mount("regions");
    expect(t.announcements()).toEqual([]);
  });

  it("hears what a timer writes, once the clock moves", async () => {
    await t.mount("regions");
    setTimeout(() => say("polite", "Later"), 100);
    await t.advance(99);
    expect(t.announcements()).toEqual([]);
    await t.advance(1);
    expect(t.announcements()).toEqual(["Later"]);
  });
});

describe("advance", () => {
  it("moves the runtime's clock and settles", async () => {
    await t.mount("field");
    const fired = vi.fn();
    setTimeout(fired, 7000);
    await t.advance(6999);
    expect(fired).not.toHaveBeenCalled();
    await t.advance(1);
    expect(fired).toHaveBeenCalledTimes(1);
  });

  it("says what is missing when the adapter has no clock", async () => {
    const clockless = createDomDriver(plainAdapter(false));
    await clockless.mount("field");
    await expect(clockless.advance(10)).rejects.toThrow(/plain runtime's adapter has no clock/);
    await clockless.cleanup();
  });
});

describe("the members that were there before", () => {
  it("still type, press and tab as they did", async () => {
    await t.mount("field");
    await t.tab();
    expect(t.focused()).toBe(byId("field"));
    await t.type("hi");
    await t.press("Backspace");
    expect(byId<HTMLTextAreaElement>("field").value).toBe("h");
    expect(t.getByRole("textbox", { name: "Message" })).toBe(byId("field"));
  });
});
