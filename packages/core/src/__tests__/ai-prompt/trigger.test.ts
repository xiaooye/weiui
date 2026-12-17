import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  createPromptTriggerController,
  findTriggerToken,
  type PromptEdit,
  type PromptTriggerDefinition,
  type PromptTriggerOptions,
  TRIGGER_ANNOUNCE_DELAY,
} from "../../ai";
import { resetDiagnostics } from "../../diagnostics";
import { fakeClock, field, fire, listen } from "./helpers";

const commands: PromptTriggerDefinition = {
  char: "/",
  kind: "command",
  label: "Commands",
  items: [
    { value: "summarize", label: "summarize", description: "Summarize the thread" },
    { value: "translate", label: "translate" },
    { value: "search", label: "search", disabled: true },
    { value: "shorten", label: "shorten" },
  ],
};
const mentions: PromptTriggerDefinition = {
  char: "@",
  kind: "mention",
  label: "People",
  items: [
    { value: "ada", label: "Ada Lovelace" },
    { value: "alan", label: "Alan Turing" },
    { value: "grace", label: "Grace Hopper" },
  ],
};

function setup(overrides: Partial<PromptTriggerOptions> = {}) {
  const clock = fakeClock();
  const { announcer, heard } = listen(clock);
  const written: PromptEdit[] = [];
  const controller = createPromptTriggerController({
    id: "t",
    triggers: [commands, mentions],
    announcer,
    scheduler: clock.scheduler,
    write: (edit) => written.push(edit),
    ...overrides,
  });
  /** Types: the textarea now holds `value`, caret at `caret` (the end by default). */
  const type = (value: string, caret = value.length) =>
    fire(controller.getTextareaProps(), "input", { currentTarget: field(value, caret) });
  const key = (name: string, fields: Record<string, unknown> = {}) =>
    fire(controller.getTextareaProps(), "keydown", { key: name, ...fields });
  const names = () => controller.getItems().map((item) => item.label);
  return { controller, clock, heard, written, type, key, names };
}

beforeEach(() => resetDiagnostics());

describe("findTriggerToken", () => {
  const both = [commands, mentions];
  it("finds a slash only at the very start, and a mention at any word start", () => {
    expect(findTriggerToken(both, "/sum", 4)).toMatchObject({ start: 0, query: "sum" });
    expect(findTriggerToken(both, "hello /sum", 10)).toBeUndefined();
    expect(findTriggerToken(both, "hi @ad", 6)).toMatchObject({ start: 3, query: "ad" });
    expect(findTriggerToken(both, "line one\n@gr", 12)).toMatchObject({ start: 9, query: "gr" });
  });
  it("leaves a trigger character inside a word, after a space, or on another line", () => {
    expect(findTriggerToken(both, "me@host", 7)).toBeUndefined();
    expect(findTriggerToken(both, "hi @ada lovelace", 16)).toBeUndefined();
    expect(findTriggerToken(both, "@ada\nnext", 9)).toBeUndefined();
    expect(findTriggerToken(both, "a/b", 3)).toBeUndefined();
  });
  it("lets a query hold spaces where the trigger allows them", () => {
    const spaced = { ...mentions, allowSpaces: true };
    expect(findTriggerToken([commands, spaced], "hi @ada love", 12)).toMatchObject({
      start: 3,
      query: "ada love",
    });
  });
  it("reads the token up to the caret, not the end of the text", () => {
    expect(findTriggerToken(both, "hi @ad and more", 6)).toMatchObject({ start: 3, query: "ad" });
  });
});

describe("createPromptTriggerController", () => {
  it("keeps the textarea a textbox that points at the listbox and the highlighted option while open", () => {
    const { controller, type } = setup();
    const closed = controller.getTextareaProps().attributes;
    expect(closed).toMatchObject({ "aria-autocomplete": "list", "aria-haspopup": "listbox" });
    expect(closed?.role).toBeUndefined();
    expect(closed?.["aria-controls"]).toBeUndefined();
    type("/");
    expect(controller.getState()).toMatchObject({
      open: true,
      kind: "command",
      query: "",
      start: 0,
    });
    const open = controller.getTextareaProps().attributes;
    expect(open?.["aria-controls"]).toBe("t-listbox");
    expect(open?.["aria-activedescendant"]).toBe("t-option-summarize");
    expect(controller.getListboxProps().attributes).toMatchObject({
      role: "listbox",
      "aria-label": "Commands",
    });
    expect(controller.getItemProps(0).attributes).toMatchObject({
      role: "option",
      id: "t-option-summarize",
      "aria-selected": true,
      "aria-labelledby": "t-label-summarize",
      "aria-describedby": "t-description-summarize",
      "data-highlighted": "",
    });
    expect(controller.getItemProps(2).attributes?.["aria-disabled"]).toBe(true);
  });

  it("filters by what follows the trigger, and tells the owner the query", () => {
    const onQueryChange = vi.fn();
    const { controller, type, names } = setup({ onQueryChange });
    type("hey @");
    expect(names()).toEqual(["Ada Lovelace", "Alan Turing", "Grace Hopper"]);
    type("hey @a");
    type("hey @al");
    expect(names()).toEqual(["Alan Turing"]);
    expect(onQueryChange.mock.calls).toEqual([
      ["mention", ""],
      ["mention", "a"],
      ["mention", "al"],
    ]);
    expect(controller.getStatusText()).toBe("");
    type("hey @zz");
    expect(names()).toEqual([]);
    expect(controller.getStatusText()).toBe("No matches");
    expect(controller.getStatusProps().attributes?.hidden).toBeUndefined();
  });

  it("does not open for a slash mid-text", () => {
    const { controller, type } = setup();
    type("ask /sum");
    expect(controller.getState().open).toBe(false);
  });

  it("moves through enabled items with the arrows, wrapping; hover highlights", () => {
    const { controller, type, key } = setup();
    type("/");
    expect(key("ArrowDown").defaultPrevented).toBe(true);
    expect(controller.getTextareaProps().attributes?.["aria-activedescendant"]).toBe(
      "t-option-translate",
    );
    key("ArrowDown");
    expect(controller.getTextareaProps().attributes?.["aria-activedescendant"]).toBe(
      "t-option-shorten",
    );
    key("ArrowDown");
    expect(controller.getTextareaProps().attributes?.["aria-activedescendant"]).toBe(
      "t-option-summarize",
    );
    key("ArrowUp");
    expect(controller.getTextareaProps().attributes?.["aria-activedescendant"]).toBe(
      "t-option-shorten",
    );
    fire(controller.getItemProps(1), "pointermove");
    expect(controller.getTextareaProps().attributes?.["aria-activedescendant"]).toBe(
      "t-option-translate",
    );
    fire(controller.getItemProps(2), "pointermove");
    expect(controller.getTextareaProps().attributes?.["aria-activedescendant"]).toBe(
      "t-option-translate",
    );
  });

  it("inserts on Enter without letting it through, writing over the token only, caret after it", () => {
    const onSelect = vi.fn();
    const { controller, type, key, written } = setup({ onSelect });
    type("hi @al and more", 6);
    expect(key("Enter").defaultPrevented).toBe(true);
    expect(onSelect).toHaveBeenCalledWith("mention", expect.objectContaining({ value: "alan" }));
    expect(written).toEqual([
      { start: 3, end: 6, text: "@Alan Turing ", value: "hi @Alan Turing  and more", caret: 16 },
    ]);
    expect(controller.getState().open).toBe(false);
  });

  it("inserts on Tab, an item's own insert when it has one", () => {
    const { type, key, written } = setup({
      triggers: [{ ...commands, items: [{ value: "x", label: "explain", insert: "/explain:" }] }],
    });
    type("/ex");
    expect(key("Tab").defaultPrevented).toBe(true);
    expect(written[0]).toMatchObject({ value: "/explain:", caret: 9 });
  });

  it("only closes on Enter with nothing to choose; Tab then moves on", () => {
    const { controller, type, key, written } = setup();
    type("/zzz");
    expect(key("Enter").defaultPrevented).toBe(true);
    expect(controller.getState().open).toBe(false);
    type("/zzzz");
    expect(key("Tab").defaultPrevented).toBe(false);
    expect(written).toEqual([]);
  });

  it("chooses on click; a press in the popup keeps focus in the textarea", () => {
    const { controller, type, written } = setup();
    type("/");
    expect(fire(controller.getItemProps(1), "mousedown").defaultPrevented).toBe(true);
    expect(fire(controller.getPopupProps(), "mousedown").defaultPrevented).toBe(true);
    fire(controller.getItemProps(1), "click");
    expect(written[0]?.value).toBe("/translate ");
  });

  it("skips the insertion when onSelect says false", () => {
    const { controller, type, key, written } = setup({ onSelect: () => false });
    type("/sum");
    key("Enter");
    expect(written).toEqual([]);
    expect(controller.getState().open).toBe(false);
    // The token stays, and does not reopen as the caret moves within it.
    fire(controller.getTextareaProps(), "click", { currentTarget: field("/sum", 2) });
    expect(controller.getState().open).toBe(false);
  });

  it("closes on Escape, keeps the text, and does not reopen for this occurrence", () => {
    const { controller, type, key } = setup();
    type("hi @ad");
    expect(key("Escape").defaultPrevented).toBe(true);
    expect(controller.getState().open).toBe(false);
    type("hi @ada");
    expect(controller.getState().open).toBe(false);
    // A new occurrence opens again.
    type("hi @ada ");
    type("hi @ada @");
    expect(controller.getState()).toMatchObject({ open: true, start: 8 });
  });

  it("closes on Space without allowSpaces, and as the caret leaves the token", () => {
    const { controller, type, key } = setup();
    type("hi @ad");
    expect(key(" ").defaultPrevented).toBe(false);
    expect(controller.getState().open).toBe(false);
    type("hi @ad");
    expect(controller.getState().open).toBe(true);
    fire(controller.getTextareaProps(), "keyup", {
      key: "ArrowLeft",
      currentTarget: field("hi @ad", 2),
    });
    expect(controller.getState().open).toBe(false);
  });

  it("closes when Backspace takes the trigger character", () => {
    const { controller, type } = setup();
    type("/");
    type("");
    expect(controller.getState().open).toBe(false);
  });

  it("waits for compositionend to filter", () => {
    const { controller, type } = setup();
    fire(controller.getTextareaProps(), "compositionstart");
    type("@あ");
    expect(controller.getState().open).toBe(false);
    fire(controller.getTextareaProps(), "compositionend", { currentTarget: field("@あ") });
    expect(controller.getState()).toMatchObject({ open: true, query: "あ" });
  });

  it("ignores keys while composing", () => {
    const { controller, type, key, written } = setup();
    type("/");
    expect(key("Enter", { keyCode: 229 }).defaultPrevented).toBe(false);
    expect(written).toEqual([]);
    expect(controller.getState().open).toBe(true);
  });

  it("closes on blur", () => {
    const { controller, type } = setup();
    type("/");
    fire(controller.getTextareaProps(), "blur");
    expect(controller.getState().open).toBe(false);
  });

  it("says the result count once typing settles, and No matches, and Loading", () => {
    let loading = false;
    const { controller, clock, heard, type } = setup({
      triggers: [commands, { ...mentions, loading: () => loading }],
    });
    type("@");
    type("@a");
    clock.advance(TRIGGER_ANNOUNCE_DELAY - 1);
    expect(heard).toEqual([]);
    clock.advance(200);
    expect(heard).toEqual(["3 results"]);
    type("@al");
    clock.advance(TRIGGER_ANNOUNCE_DELAY + 100);
    expect(heard).toEqual(["3 results", "1 result"]);
    type("@alz");
    clock.advance(TRIGGER_ANNOUNCE_DELAY + 100);
    expect(heard.at(-1)).toBe("No matches");
    loading = true;
    controller.syncResults();
    clock.advance(TRIGGER_ANNOUNCE_DELAY + 100);
    expect(heard.at(-1)).toBe("Loading");
    expect(controller.getStatusText()).toBe("Loading");
  });

  it("says nothing once closed", () => {
    const { clock, heard, type } = setup();
    type("/");
    type("");
    clock.advance(1000);
    expect(heard).toEqual([]);
  });

  it("places the popup below the caret, above it when there is no room, inside the viewport", () => {
    const { controller, type } = setup();
    controller.place(
      { left: 10, top: 10, width: 1, height: 20 },
      { width: 200, height: 100 },
      { width: 800, height: 600 },
    );
    expect(controller.getState().position).toBeUndefined();
    type("/");
    controller.place(
      { left: 40, top: 100, width: 1, height: 20 },
      { width: 200, height: 100 },
      { width: 800, height: 600 },
    );
    expect(controller.getState().position).toEqual({ x: 40, y: 124, placement: "bottom-start" });
    expect(controller.getPopupProps().style).toEqual({
      position: "fixed",
      left: "40px",
      top: "124px",
    });
    expect(controller.getPopupProps().attributes?.["data-placement"]).toBe("bottom-start");
    controller.place(
      { left: 700, top: 550, width: 1, height: 20 },
      { width: 200, height: 100 },
      { width: 800, height: 600 },
    );
    expect(controller.getState().position).toEqual({ x: 592, y: 446, placement: "top-start" });
    const before = controller.getState();
    controller.place(
      { left: 700, top: 550, width: 1, height: 20 },
      { width: 200, height: 100 },
      { width: 800, height: 600 },
    );
    expect(controller.getState()).toBe(before);
  });

  it("reports WUI210 for a trigger of more than one character, or a character used twice, and skips it", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { controller, type } = setup({
      triggers: [commands, { ...mentions, char: "@@" }, { ...mentions, kind: "again", char: "/" }],
    });
    type("hi @a");
    expect(controller.getState().open).toBe(false);
    expect(warn.mock.calls.some(([message]) => String(message).includes("WUI210"))).toBe(true);
    warn.mockRestore();
  });

  it("renders a hidden popup when closedContent is hidden, with aria-controls throughout", () => {
    const { controller } = setup({ closedContent: "hidden" });
    expect(controller.getPopupProps().attributes?.hidden).toBe(true);
    expect(controller.getTextareaProps().attributes?.["aria-controls"]).toBe("t-listbox");
  });
});
