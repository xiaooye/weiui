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
  live: (container) => {
    container.innerHTML =
      '<p role="status" id="status"></p><div aria-live="assertive" id="urgent"></div>' +
      '<div role="alert" id="alert"></div><div aria-live="off" role="status" id="quiet"></div>' +
      '<div id="plain-text"></div>';
  },
  chooser: (container) => {
    container.innerHTML =
      '<button type="button" id="browse">Browse</button><input type="file" id="files" hidden multiple>' +
      '<label>Pick <input type="file" id="labelled"></label><button type="button" id="nothing">Nothing</button>';
    const files = container.querySelector<HTMLInputElement>("#files");
    container.querySelector("#browse")?.addEventListener("click", () => files?.click());
  },
  form: (container) => {
    container.innerHTML =
      '<form id="order"><label>Email <input type="email" id="email"></label>' +
      '<label>Code <input id="code" maxlength="3"></label>' +
      '<label>Note <textarea id="note" maxlength="2"></textarea></label>' +
      '<label>Size <select id="size"><option>Small</option><option disabled>Medium</option><option>Large</option></select></label>' +
      '<label>Volume <input type="range" id="volume" min="0" max="10" step="2" value="4"></label>' +
      '<button type="submit" id="send">Send</button></form>' +
      '<form id="lone"><label>Search <input id="query"></label></form>';
  },
  radios: (container) => {
    container.innerHTML =
      '<button type="button" id="before">Before</button>' +
      '<label><input type="radio" name="size" id="small"> Small</label>' +
      '<label><input type="radio" name="size" id="medium" checked> Medium</label>' +
      '<label><input type="radio" name="size" id="large"> Large</label>' +
      '<label><input type="radio" name="tone" id="warm"> Warm</label>' +
      '<label><input type="radio" name="tone" id="cool"> Cool</label>' +
      '<button type="button" id="after">After</button>';
  },
  directed: (container) => {
    container.innerHTML =
      '<div id="outer"><span id="inner">x</span><p dir="ltr" id="back">y</p></div>';
  },
  pressed: (container) => {
    container.innerHTML =
      '<button type="button" id="plain-button">Go</button><a href="#x" id="link">Link</a>' +
      '<a href="#y" tabindex="0" id="stop-link">Stop</a><input id="text"><input type="checkbox" id="check">' +
      '<input type="range" id="range"><select id="choice"><option>One</option></select>' +
      '<button type="button" tabindex="-1" id="roving">Roving</button>' +
      '<div tabindex="-1" id="group"><button type="button" id="inside">Inside</button></div>';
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

describe("spoken", () => {
  const flush = () => Promise.resolve();

  it("records what each live region said, in order, by its politeness", async () => {
    await t.mount("live");
    byId("status").textContent = "Saved";
    await flush();
    byId("urgent").textContent = "Connection lost";
    await flush();
    byId("alert").textContent = "Failed";
    byId("quiet").textContent = "Not read out";
    byId("plain-text").textContent = "Not a live region";
    await flush();
    byId("status").textContent = "";
    await flush();
    byId("status").textContent = "Saved";
    expect(t.spoken()).toEqual(["Saved", "Connection lost", "Failed", "Saved"]);
    expect(t.spoken({ priority: "assertive" })).toEqual(["Connection lost", "Failed"]);
    expect(t.spoken({ priority: "polite" })).toEqual(["Saved", "Saved"]);
  });

  it("hears a region added with its text only when it is an alert", async () => {
    await t.mount("live");
    const status = document.createElement("p");
    status.setAttribute("role", "status");
    status.textContent = "Added saying this";
    const alert = document.createElement("p");
    alert.setAttribute("role", "alert");
    alert.textContent = "Added alert";
    byId("plain-text").append(status, alert);
    await flush();
    status.textContent = "Then this";
    expect(t.spoken()).toEqual(["Added alert", "Then this"]);
  });

  it("hears a region shared across mounts only for what it says after the mount", async () => {
    const shared = document.createElement("div");
    shared.setAttribute("role", "status");
    shared.textContent = "From before";
    document.body.append(shared);
    try {
      await t.mount("live");
      expect(t.spoken()).toEqual([]);
      shared.textContent = "Now";
      expect(t.spoken()).toEqual(["Now"]);
    } finally {
      shared.remove();
    }
  });
});

describe("chooseFiles", () => {
  const file = new File(["hello"], "notes.txt", { type: "text/plain" });

  it("gives the file input a button opens the files chosen, then input and change", async () => {
    await t.mount("chooser");
    const input = byId<HTMLInputElement>("files");
    const seen = log(input, ["input", "change"]);
    await t.chooseFiles([file], () => t.click(byId("browse")));
    expect(seen).toEqual(["input", "change"]);
    expect(Array.from(input.files ?? []).map((each) => each.name)).toEqual(["notes.txt"]);
  });

  it("opens the chooser of a file input through its label", async () => {
    await t.mount("chooser");
    const input = byId<HTMLInputElement>("labelled");
    await t.chooseFiles([file], () => t.click(input));
    expect(input.files?.[0]?.name).toBe("notes.txt");
  });

  it("throws when the action opened no file chooser", async () => {
    await t.mount("chooser");
    await expect(t.chooseFiles([file], () => t.click(byId("nothing")))).rejects.toThrow(
      /opened no file chooser/,
    );
  });
});

describe("browser defaults for forms", () => {
  it("types into an email field, which has no text selection", async () => {
    await t.mount("form");
    await t.click(byId("email"));
    await t.type("a@b");
    expect(byId<HTMLInputElement>("email").value).toBe("a@b");
  });

  it("stops typing and pasting at a field's maxlength", async () => {
    await t.mount("form");
    const code = byId<HTMLInputElement>("code");
    const seen = log(code, ["input"]);
    await t.click(code);
    await t.type("12345");
    expect(code.value).toBe("123");
    expect(seen).toHaveLength(3);
    await t.click(byId("note"));
    await t.paste("abc");
    expect(byId<HTMLTextAreaElement>("note").value).toBe("ab");
  });

  it("fires change once an edit is committed: on leaving the field, or Enter", async () => {
    await t.mount("form");
    const email = byId("email");
    const seen = log(email, ["change"]);
    await t.click(email);
    await t.tab();
    expect(seen).toEqual([]);
    await t.click(email);
    await t.type("x");
    await t.tab();
    expect(seen).toEqual(["change"]);
    await t.click(email);
    await t.type("y");
    byId("order").addEventListener("submit", (event) => event.preventDefault());
    await t.press("Enter");
    expect(seen).toEqual(["change", "change"]);
  });

  it("submits a form with Enter in its field: by its default button, or a lone field", async () => {
    await t.mount("form");
    const submits: string[] = [];
    for (const id of ["order", "lone"])
      byId(id).addEventListener("submit", (event) => {
        event.preventDefault();
        submits.push(id);
      });
    const clicks = log(byId("send"), ["click"]);
    await t.click(byId("email"));
    await t.press("Enter");
    expect(clicks).toEqual(["click"]);
    await t.click(byId("query"));
    await t.press("Enter");
    expect(submits).toEqual(["order", "lone"]);
  });

  it("chooses a native select's option through its picker", async () => {
    await t.mount("form");
    const size = byId<HTMLSelectElement>("size");
    const seen = log(size, ["input", "change"]);
    await t.selectOption(size, "Large");
    expect(size.value).toBe("Large");
    expect(t.focused()).toBe(size);
    expect(seen).toEqual(["input", "change"]);
    await expect(t.selectOption(size, "Medium")).rejects.toThrow(/no enabled option "Medium"/);
  });

  it("steps a native range with the arrow keys, Home and End, mirrored right to left", async () => {
    await t.mount("form");
    const volume = byId<HTMLInputElement>("volume");
    const seen = log(volume, ["input", "change"]);
    await t.click(volume);
    await t.press("ArrowRight");
    expect(volume.value).toBe("6");
    expect(seen).toEqual(["input", "change"]);
    await t.press("ArrowDown");
    await t.press("ArrowDown");
    expect(volume.value).toBe("2");
    await t.press("End");
    expect(volume.value).toBe("10");
    await t.press("ArrowUp");
    expect(volume.value).toBe("10");
    await t.press("Home");
    expect(volume.value).toBe("0");
    await t.mount("form", { direction: "rtl" });
    await t.click(byId("volume"));
    await t.press("ArrowLeft");
    expect(byId<HTMLInputElement>("volume").value).toBe("6");
  });
});

describe("Tab and a group of native radios", () => {
  it("stops once per group: on its checked radio, else its first going forward", async () => {
    await t.mount("radios");
    await t.click(byId("before"));
    await t.tab();
    expect(t.focused()).toBe(byId("medium"));
    await t.tab();
    expect(t.focused()).toBe(byId("warm"));
    await t.tab();
    expect(t.focused()).toBe(byId("after"));
  });

  it("enters a group with none checked on its first radio going backward too, and leaves from any", async () => {
    await t.mount("radios");
    await t.click(byId("after"));
    await t.tab({ shift: true });
    expect(t.focused()).toBe(byId("warm"));
    byId("small").focus();
    await t.tab();
    expect(t.focused()).toBe(byId("warm"));
  });
});

describe("chooseFiles, twice", () => {
  it("replaces the files of an input chosen before", async () => {
    await t.mount("chooser");
    const input = byId<HTMLInputElement>("files");
    const first = new File(["a"], "a.txt", { type: "text/plain" });
    const second = new File(["b"], "b.txt", { type: "text/plain" });
    await t.chooseFiles([first], () => t.click(byId("browse")));
    await t.chooseFiles([second], () => t.click(byId("browse")));
    expect(Array.from(input.files ?? []).map((file) => file.name)).toEqual(["b.txt"]);
  });
});

describe("mount with a direction", () => {
  it("lays the fixture out right to left: dir on its container, read as its computed direction", async () => {
    await t.mount("directed", { direction: "rtl" });
    expect(byId("outer").closest("[dir]")?.getAttribute("dir")).toBe("rtl");
    expect(getComputedStyle(byId("inner")).direction).toBe("rtl");
    expect(getComputedStyle(byId("back")).direction).toBe("ltr");
  });

  it("leaves the next mount, and the page, left to right", async () => {
    await t.mount("directed", { direction: "rtl" });
    await t.mount("directed");
    expect(byId("outer").closest("[dir]")).toBeNull();
    expect(getComputedStyle(byId("inner")).direction).not.toBe("rtl");
  });
});

describe("what a press focuses", () => {
  it("is the nearest focusable element, and so is where a click leaves focus", async () => {
    await t.mount("pressed");
    for (const id of [
      "plain-button",
      "link",
      "text",
      "check",
      "range",
      "choice",
      "roving",
      "inside",
    ]) {
      expect(t.pressFocus(byId(id)), id).toBe(byId(id));
      await t.click(byId(id));
      expect(t.focused(), id).toBe(byId(id));
    }
  });

  it("is, as Safari has it, no plain button, checkbox, range or link: a field, a select, a tabindex", async () => {
    const safari = createDomDriver(plainAdapter(), { pressFocus: "safari" });
    await safari.mount("pressed");
    const left: Record<string, string | null> = {
      "plain-button": null,
      link: null,
      "stop-link": "stop-link",
      text: "text",
      check: null,
      range: null,
      choice: "choice",
      roving: "roving",
      inside: "group",
    };
    for (const [id, to] of Object.entries(left)) {
      const expected = to === null ? null : byId(to);
      expect(safari.pressFocus(byId(id)), id).toBe(expected);
      byId("text").focus();
      await safari.click(byId(id));
      expect(safari.focused(), `after a click on ${id}`).toBe(expected);
    }
    await safari.cleanup();
  });
});

describe("the platform's modifier", () => {
  it("is Ctrl, and ⌘ where the platform is Apple's", async () => {
    await t.mount("field");
    const field = byId<HTMLTextAreaElement>("field");
    field.focus();
    const seen = log(field, ["keydown"], (event) => {
      const key = event as KeyboardEvent;
      return `${key.ctrlKey ? "ctrl+" : ""}${key.metaKey ? "meta+" : ""}${key.key}`;
    });
    await t.press("k", { mod: true });
    vi.spyOn(navigator, "platform", "get").mockReturnValue("MacIntel");
    await t.press("k", { mod: true });
    expect(seen).toEqual(["keydown:ctrl+k", "keydown:meta+k"]);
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
