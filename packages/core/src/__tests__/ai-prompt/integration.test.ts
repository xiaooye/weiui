/*
 * The prompt's parts working together through Core (added 2026-12-17): the prompt input with the
 * attachments and the trigger around it, suggestions inside it, and the edit written as typing.
 */
import { describe, expect, it, vi } from "vitest";
import {
  createPromptAttachmentsController,
  createPromptInputController,
  createPromptSuggestionsController,
  createPromptTriggerController,
  type PromptAttachment,
  supportsFieldSizing,
  writeEdit,
} from "../../ai";
import { event, fire } from "./helpers";

/** A stand-in textarea that records what is written into it. */
function textarea(value = "") {
  const events: string[] = [];
  const self = {
    value,
    selection: [value.length, value.length] as [number, number],
    ownerDocument: { activeElement: undefined as unknown, getElementById: (_: string) => self },
    focus: vi.fn(() => {
      self.ownerDocument.activeElement = self;
    }),
    setSelectionRange(start: number, end: number) {
      self.selection = [start, end];
    },
    dispatchEvent(fired: { type: string }) {
      events.push(fired.type);
      return true;
    },
    events,
  };
  return self;
}

const photo: PromptAttachment = {
  id: "f1",
  name: "photo.png",
  size: 10,
  mediaType: "image/png",
  status: "done",
};

describe("writeEdit", () => {
  it("writes the value, says so with an input event, puts the caret after it and focuses", () => {
    const field = textarea("hi /su");
    expect(
      writeEdit(field, {
        start: 3,
        end: 6,
        text: "/summarize ",
        value: "hi /summarize ",
        caret: 14,
      }),
    ).toBe(true);
    expect(field.value).toBe("hi /summarize ");
    expect(field.events).toEqual(["input"]);
    expect(field.selection).toEqual([14, 14]);
    expect(field.focus).toHaveBeenCalled();
    expect(writeEdit(undefined, { start: 0, end: 0, text: "", value: "", caret: 0 })).toBe(false);
  });

  it("knows no field sizing where there is no CSS", () => {
    expect(supportsFieldSizing()).toBe(false);
  });
});

describe("createPromptInputController with what is around it", () => {
  it("sends the attachments with the text, waits for uploads, and clears them once sent", () => {
    let list: readonly PromptAttachment[] = [{ ...photo, status: "uploading" }];
    const attachments = createPromptAttachmentsController({
      id: "a",
      attachments: () => list,
      onAttachmentsChange: (next) => {
        list = next;
      },
    });
    const onSubmit = vi.fn();
    const prompt = createPromptInputController({ id: "p", onSubmit, attachments });
    expect(prompt.getSubmitState()).toBe("blocked");
    list = [photo];
    expect(prompt.getSubmitState()).toBe("ready");
    expect(prompt.submit()).toBe(true);
    expect(onSubmit).toHaveBeenCalledWith("", { attachments: [photo] });
    expect(list).toEqual([]);
  });

  it("its form takes dropped files and its textarea pasted ones; the trigger's keys come first", () => {
    const attachments = createPromptAttachmentsController({ id: "a" });
    const trigger = createPromptTriggerController({
      id: "t",
      triggers: [
        { char: "/", kind: "command", label: "Commands", items: [{ value: "x", label: "x" }] },
      ],
    });
    const prompt = createPromptInputController({
      id: "p",
      onSubmit: () => {},
      attachments,
      trigger,
    });
    expect(Object.keys(prompt.getRootProps().listeners ?? {})).toEqual(
      expect.arrayContaining(["submit", "drop", "dragover"]),
    );
    const textareaProps = prompt.getTextareaProps();
    expect(textareaProps.listeners?.paste).toBeTypeOf("function");
    expect(textareaProps.attributes?.["aria-haspopup"]).toBe("listbox");
    const field = textarea("/");
    fire(textareaProps, "input", { currentTarget: { ...field, selectionStart: 1 } });
    expect(trigger.getState().open).toBe(true);
    // Enter chooses the item: the trigger prevents it, so the prompt does not send.
    const enter = event({ key: "Enter", currentTarget: field });
    prompt.getTextareaProps().listeners?.keydown?.(enter);
    expect(enter.defaultPrevented).toBe(true);
    expect(field.value).toBe("/x ");
  });

  it("applyEdit writes into its textarea, found by its ID, else into its value", () => {
    const field = textarea("old");
    const prompt = createPromptInputController({ id: "p", onSubmit: () => {} });
    prompt.applyEdit({ start: 0, end: 3, text: "new", value: "new", caret: 3 }, field);
    expect(field.value).toBe("new");
    prompt.applyEdit({ start: 0, end: 3, text: "kept", value: "kept", caret: 4 });
    expect(prompt.getValue()).toBe("kept");
  });
});

describe("createPromptSuggestionsController in a prompt", () => {
  const items = [{ value: "plan", label: "Plan a trip" }];

  it("fill writes the suggestion into the prompt; send sends it", () => {
    const onSubmit = vi.fn();
    const prompt = createPromptInputController({ id: "p", onSubmit, defaultValue: "draft" });
    const field = textarea("draft");
    let action: "fill" | "send" = "fill";
    const suggestions = createPromptSuggestionsController({
      id: "s",
      items,
      action: () => action,
      prompt,
    });
    expect(suggestions.getItem(0)?.label).toBe("Plan a trip");
    fire(suggestions.getItemProps(0), "click", { currentTarget: field });
    expect(field.value).toBe("Plan a trip");
    action = "send";
    fire(suggestions.getItemProps(0), "click", { currentTarget: field });
    expect(onSubmit).toHaveBeenCalledWith("Plan a trip", { attachments: [] });
  });

  it("without a prompt, a press is the runtime's", () => {
    const suggestions = createPromptSuggestionsController({ id: "s", items });
    expect(suggestions.getItemProps(0).listeners).toBeUndefined();
  });
});

describe("createPromptAttachmentsController: rejections and focus", () => {
  it("each reason once; Remove focuses the neighbour before the item goes", () => {
    const attachments = createPromptAttachmentsController({
      id: "a",
      defaultAttachments: [photo, { ...photo, id: "f2", name: "b.png" }],
    });
    expect(attachments.getRejectionMessages()).toEqual([]);
    const next = { focus: vi.fn() };
    const button = {
      ownerDocument: { getElementById: (id: string) => (id === "a-remove-f2" ? next : null) },
    };
    fire(attachments.getItemRemoveProps("f1"), "click", { currentTarget: button });
    expect(next.focus).toHaveBeenCalled();
    expect(attachments.getAttachments().map((each) => each.id)).toEqual(["f2"]);
  });
});

describe("createPromptTriggerController: placing", () => {
  it("places the popup at the caret of the textarea it last heard from", () => {
    const trigger = createPromptTriggerController({
      id: "t",
      triggers: [
        { char: "@", kind: "mention", label: "People", items: [{ value: "a", label: "Ada" }] },
      ],
      measureCaret: () => ({ left: 10, top: 20, width: 1, height: 16 }),
    });
    const field = { value: "@", selectionStart: 1 };
    fire(trigger.getTextareaProps(), "input", { currentTarget: field });
    trigger.placeAt({
      getBoundingClientRect: () => ({ width: 100, height: 50 }),
      ownerDocument: { defaultView: { innerWidth: 800, innerHeight: 600 } },
    });
    expect(trigger.getState().position).toMatchObject({ x: 10, placement: "bottom-start" });
    expect(trigger.getItem(0)?.label).toBe("Ada");
  });
});
