import { describe, expect, it, vi } from "vitest";
import {
  createPromptInputController,
  editText,
  isComposingKey,
  type PromptInputOptions,
} from "../../ai";
import { resetDiagnostics } from "../../diagnostics";
import { event, fakeClock, fire, listen } from "./helpers";

function setup(overrides: Partial<PromptInputOptions> = {}) {
  const sent: string[] = [];
  const controller = createPromptInputController({
    id: "p",
    onSubmit: (value) => {
      sent.push(value);
    },
    ...overrides,
  });
  const type = (value: string) =>
    fire(controller.getTextareaProps(), "input", { currentTarget: { value } });
  const key = (key: string, fields: Record<string, unknown> = {}) =>
    fire(controller.getTextareaProps(), "keydown", { key, ...fields });
  return { controller, sent, type, key };
}

describe("createPromptInputController", () => {
  it("without onSubmit, a send is done at once and empties the textarea, as a form's", () => {
    const controller = createPromptInputController({ id: "p" });
    const type = (value: string) =>
      fire(controller.getTextareaProps(), "input", { currentTarget: { value } });
    type("Hello");
    fire(controller.getTextareaProps(), "keydown", { key: "Enter" });
    expect(controller.getValue()).toBe("");
    expect(controller.getSubmitState()).toBe("empty");
    type("Again");
    fire(controller.getRootProps(), "submit");
    expect(controller.getValue()).toBe("");
    expect(controller.submit("A suggestion")).toBe(true);
  });

  it("names the form and the textarea, describes it with the hint, and starts empty", () => {
    const { controller } = setup();
    expect(controller.getRootProps().attributes).toMatchObject({
      "data-wui-component": "prompt-input",
      "data-part": "root",
      "data-state": "empty",
      "aria-label": "Send a message",
    });
    const textarea = controller.getTextareaProps().attributes;
    expect(textarea).toMatchObject({
      "aria-label": "Message",
      "aria-describedby": "p-hint",
      enterkeyhint: "send",
      rows: 1,
      value: "",
    });
    expect(controller.getHintProps().attributes?.id).toBe("p-hint");
    expect(controller.getHintText()).toBe("Enter to send, Shift+Enter for a new line");
    expect(controller.getSubmitProps().attributes).toMatchObject({
      type: "submit",
      "aria-label": "Send message",
      "aria-disabled": "true",
    });
  });

  it("sends on Enter, prevents the newline, and empties the textarea", () => {
    const { controller, sent, type, key } = setup();
    type("Hello");
    expect(controller.getSubmitState()).toBe("ready");
    const enter = key("Enter");
    expect(enter.defaultPrevented).toBe(true);
    expect(sent).toEqual(["Hello"]);
    expect(controller.getValue()).toBe("");
  });

  it("leaves Shift+Enter (and Alt+Enter) to the textarea: a new line, nothing sent", () => {
    const { sent, type, key } = setup();
    type("Hello");
    expect(key("Enter", { shiftKey: true }).defaultPrevented).toBe(false);
    expect(key("Enter", { altKey: true }).defaultPrevented).toBe(false);
    expect(sent).toEqual([]);
  });

  it("sends on Ctrl+Enter and Cmd+Enter in both modes; plain Enter is a new line in mod-enter", () => {
    const { controller, sent, type, key } = setup({ submitKey: "mod-enter" });
    expect(controller.getHintText()).toBe("Control+Enter or Command+Enter to send");
    type("one");
    expect(key("Enter").defaultPrevented).toBe(false);
    expect(sent).toEqual([]);
    key("Enter", { ctrlKey: true });
    type("two");
    key("Enter", { metaKey: true });
    expect(sent).toEqual(["one", "two"]);
    const plain = setup();
    plain.type("three");
    plain.key("Enter", { ctrlKey: true });
    expect(plain.sent).toEqual(["three"]);
  });

  it("never sends while composing: isComposing, keyCode 229 (Safari's Enter after compositionend), or between the composition events", () => {
    const { controller, sent, type, key } = setup();
    type("にほん");
    // Chrome, Firefox: the committing Enter is marked composing.
    expect(key("Enter", { isComposing: true, keyCode: 229 }).defaultPrevented).toBe(false);
    // Safari: compositionend first, then a keydown with keyCode 229 and isComposing false.
    expect(key("Enter", { isComposing: false, keyCode: 229 }).defaultPrevented).toBe(false);
    // A runtime's wrapped event: read through its nativeEvent.
    expect(key("Enter", { nativeEvent: { isComposing: true } }).defaultPrevented).toBe(false);
    // Between compositionstart and compositionend, whatever the keydown says.
    fire(controller.getTextareaProps(), "compositionstart");
    expect(controller.getState().composing).toBe(true);
    expect(controller.getTextareaProps().attributes?.["data-composing"]).toBe("");
    expect(key("Enter").defaultPrevented).toBe(false);
    fire(controller.getTextareaProps(), "compositionend");
    expect(sent).toEqual([]);
    key("Enter");
    expect(sent).toEqual(["にほん"]);
  });

  it("knows a composing key", () => {
    expect(isComposingKey(event({ keyCode: 229 }))).toBe(true);
    expect(isComposingKey(event({ isComposing: true }))).toBe(true);
    expect(isComposingKey(event({ nativeEvent: { keyCode: 229 } }))).toBe(true);
    expect(isComposingKey(event({ keyCode: 13 }))).toBe(false);
  });

  it("does not send a blank prompt, but sends attachments alone", () => {
    const { sent, type, key } = setup();
    type("   \n ");
    expect(key("Enter").defaultPrevented).toBe(true);
    expect(sent).toEqual([]);
    const withFiles = setup({ attached: true });
    expect(withFiles.controller.getSubmitState()).toBe("ready");
    withFiles.key("Enter");
    expect(withFiles.sent).toEqual([""]);
  });

  it("is blocked while uploads are pending or disabled; disabled keeps the textarea focusable", () => {
    let pending = true;
    const { controller, sent, type, key } = setup({ attachmentsPending: () => pending });
    type("Hi");
    expect(controller.getSubmitState()).toBe("blocked");
    key("Enter");
    expect(sent).toEqual([]);
    pending = false;
    key("Enter");
    expect(sent).toEqual(["Hi"]);
    const off = setup({ disabled: true, defaultValue: "kept" });
    expect(off.controller.getSubmitState()).toBe("blocked");
    expect(off.controller.getTextareaProps().attributes).toMatchObject({
      readonly: true,
      "aria-disabled": "true",
    });
    expect(off.controller.getTextareaProps().attributes?.disabled).toBeUndefined();
  });

  it("turns Send into Stop while streaming, on the same part; Stop calls onStop", () => {
    let streaming = false;
    const onStop = vi.fn();
    const { controller, type } = setup({ streaming: () => streaming, onStop });
    type("Hi");
    streaming = true;
    expect(controller.getSubmitState()).toBe("streaming");
    const submit = controller.getSubmitProps();
    expect(submit.attributes).toMatchObject({ type: "button", "aria-label": "Stop response" });
    expect(submit.attributes?.["aria-disabled"]).toBeUndefined();
    const click = fire(submit, "click");
    expect(click.defaultPrevented).toBe(true);
    expect(onStop).toHaveBeenCalledOnce();
  });

  it("keeps typing open while streaming; Enter then says why nothing was sent, once per response", () => {
    resetDiagnostics();
    const clock = fakeClock();
    const { announcer, heard } = listen(clock);
    let streaming = true;
    const { controller, sent, type, key } = setup({ streaming: () => streaming, announcer });
    type("Next question");
    expect(controller.getValue()).toBe("Next question");
    expect(key("Enter").defaultPrevented).toBe(true);
    key("Enter");
    clock.advance(200);
    expect(sent).toEqual([]);
    expect(heard).toEqual(["A response is in progress. Wait for it, or stop it"]);
    streaming = false;
    controller.getSubmitState();
    streaming = true;
    key("Enter");
    clock.advance(200);
    expect(heard).toHaveLength(2);
    expect(controller.getValue()).toBe("Next question");
  });

  it("sends while streaming with submitWhileStreaming", () => {
    const { sent, type, key } = setup({ streaming: true, submitWhileStreaming: true });
    type("queued");
    key("Enter");
    expect(sent).toEqual(["queued"]);
  });

  it("loses nothing when the owner vetoes the send, or throws", () => {
    const { controller, type, key } = setup({ onSubmit: () => false });
    type("keep me");
    expect(controller.submit()).toBe(false);
    key("Enter");
    expect(controller.getValue()).toBe("keep me");
    const throwing = setup({
      onSubmit: () => {
        throw new Error("offline");
      },
    });
    throwing.type("keep me too");
    expect(() => throwing.key("Enter")).toThrow("offline");
    expect(throwing.controller.getValue()).toBe("keep me too");
  });

  it("gives the text back when the owner's promise says false, unless something new was typed", async () => {
    let answer: (value: unknown) => void = () => {};
    const { controller, type, key } = setup({
      onSubmit: () =>
        new Promise((resolve) => {
          answer = resolve;
        }),
    });
    type("draft");
    key("Enter");
    expect(controller.getValue()).toBe("");
    answer(false);
    await Promise.resolve();
    await Promise.resolve();
    expect(controller.getValue()).toBe("draft");

    key("Enter");
    type("newer");
    answer(false);
    await Promise.resolve();
    await Promise.resolve();
    expect(controller.getValue()).toBe("newer");
  });

  it("keeps the text with clearOnSubmit false", () => {
    const { controller, sent, type, key } = setup({ clearOnSubmit: false });
    type("again");
    key("Enter");
    expect(sent).toEqual(["again"]);
    expect(controller.getValue()).toBe("again");
  });

  it("sends a given value (a suggestion) and leaves the draft alone", () => {
    const { controller, sent, type } = setup();
    type("my draft");
    expect(controller.submit("Summarize this")).toBe(true);
    expect(sent).toEqual(["Summarize this"]);
    expect(controller.getValue()).toBe("my draft");
  });

  it("reports the value to an owner that holds it, and shows only the owner's", () => {
    const onValueChange = vi.fn();
    const { controller, type } = setup({ value: () => "owned", onValueChange });
    type("typed");
    expect(onValueChange).toHaveBeenCalledWith("typed");
    expect(controller.getValue()).toBe("owned");
    expect(controller.getTextareaProps().attributes?.value).toBe("owned");
  });

  it("inserts text at a selection and gives the edit, caret after it", () => {
    const { controller, type } = setup();
    type("Hello world");
    expect(controller.insertText("big ", { start: 6, end: 6 })).toEqual({
      start: 6,
      end: 6,
      text: "big ",
      value: "Hello big world",
      caret: 10,
    });
    expect(controller.getValue()).toBe("Hello big world");
    expect(controller.insertText("!").value).toBe("Hello big world!");
    expect(editText("abc", { start: 5, end: 1 }, "X")).toMatchObject({
      start: 1,
      end: 3,
      value: "aX",
    });
  });

  it("fits the height between minRows and maxRows", () => {
    const { controller } = setup({ minRows: 2, maxRows: 4 });
    const metrics = { lineHeight: 20, paddingY: 10, borderY: 2 };
    expect(controller.fit({ ...metrics, scrollHeight: 10 })).toEqual({
      height: 52,
      overflowY: "hidden",
    });
    expect(controller.fit({ ...metrics, scrollHeight: 500 })).toEqual({
      height: 92,
      overflowY: "auto",
    });
    expect(controller.getTextareaProps().style).toMatchObject({
      "--wui-prompt-min-rows": 2,
      "--wui-prompt-max-rows": 4,
    });
  });

  it("prevents the form's own submission and routes it to submit; an inert Send does nothing", () => {
    const { controller, sent, type } = setup();
    expect(fire(controller.getSubmitProps(), "click").defaultPrevented).toBe(true);
    type("via form");
    expect(fire(controller.getSubmitProps(), "click").defaultPrevented).toBe(false);
    const submit = fire(controller.getRootProps(), "submit");
    expect(submit.defaultPrevented).toBe(true);
    expect(sent).toEqual(["via form"]);
  });

  it("keeps one state object while nothing changed", () => {
    const { controller, type } = setup();
    const first = controller.getState();
    expect(controller.getState()).toBe(first);
    const states: string[] = [];
    controller.subscribe((state) => states.push(state.value));
    type("x");
    expect(controller.getState()).not.toBe(first);
    expect(states).toEqual(["x"]);
  });
});
