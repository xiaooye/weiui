/*
 * PromptInput (docs/design/ai-components.md §7.1): the composer. A textarea that sends on Enter —
 * never while an input method is composing — one Send/Stop button that is never swapped for
 * another element, and a hint that says how to send. Growing with the text is the textarea
 * controller's `fit`, used only where CSS `field-sizing: content` cannot do it.
 */

import {
  type Controller,
  fieldValue,
  type Live,
  live,
  prevent,
  updateStore,
} from "../../controllers/shared";
import {
  createTextareaController,
  type TextareaFit,
  type TextareaMetrics,
} from "../../controllers/textarea";
import { semanticPart, type WeiDOMProps, type WeiUIEvent } from "../../dom";
import { createIds } from "../../ids";
import { createStore } from "../../store";
import { announceThrough } from "../announcer";
import { type AiControllerOptions, aiTextFor } from "../options";

export type PromptSubmitState = "empty" | "ready" | "streaming" | "blocked";

export interface PromptInputState {
  value: string;
  /** An input method is composing text in the textarea: no key sends. */
  composing: boolean;
  submitState: PromptSubmitState;
}

export interface PromptInputOptions extends AiControllerOptions {
  id: string;
  /** The owner's text, for an owner that holds it. */
  value?: () => string | undefined;
  /** @default "" */
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** The textarea's accessible name. @default `prompt.label` */
  label?: Live<string | undefined>;
  /**
   * Sends the text. It may answer `false` to veto the send: the text stays as it is. A promise is
   * waited on: if it rejects or resolves to `false`, the text comes back into a textarea that is
   * still empty. Anything else is a send.
   */
  onSubmit: (value: string) => unknown;
  /** The Stop button was pressed while a response streams. */
  onStop?: () => void;
  /** A response is streaming: the button is Stop, and sending waits. @default false */
  streaming?: Live<boolean>;
  /** Enter sends even while a response streams. @default false */
  submitWhileStreaming?: Live<boolean>;
  /** @default "enter" */
  submitKey?: Live<"enter" | "mod-enter">;
  /** Files are attached: a prompt with no text may be sent. @default false */
  attached?: Live<boolean>;
  /** Attachments are still uploading: sending waits. @default false */
  attachmentsPending?: Live<boolean>;
  /** @default 1 */
  minRows?: Live<number>;
  /** @default 8 */
  maxRows?: Live<number>;
  maxLength?: Live<number | undefined>;
  /** Nothing can be typed or sent; the text stays readable and focusable. @default false */
  disabled?: Live<boolean>;
  /** The text is emptied once it is sent. @default true */
  clearOnSubmit?: Live<boolean>;
}

/** Where a piece of text goes: a selection, collapsed for a caret. */
export interface PromptSelection {
  start: number;
  end: number;
}

/**
 * An edit of the prompt's text: `text` written over `start`…`end`, giving `value`, with the caret
 * after it at `caret`. A runtime applies it as a user's edit where it can (so that undo takes it
 * back in one step), else writes `value` and puts the caret at `caret`.
 */
export interface PromptEdit {
  start: number;
  end: number;
  text: string;
  value: string;
  caret: number;
}

export interface PromptInputController extends Controller<PromptInputState> {
  getValue(): string;
  setValue(value: string): void;
  getSubmitState(): PromptSubmitState;
  /**
   * Sends the text, or `value` in its place (a suggestion: the draft is then left alone). Returns
   * whether it was handed to `onSubmit` and not vetoed.
   */
  submit(value?: string): boolean;
  stop(): void;
  /** Writes `text` over `selection` (the end of the text without one) and returns the edit. */
  insertText(text: string, selection?: PromptSelection): PromptEdit;
  /** The height the textarea should have, where CSS cannot grow it (`field-sizing`). */
  fit(metrics: TextareaMetrics): TextareaFit;
  getHintText(): string;
  getRootProps(): WeiDOMProps;
  getTextareaProps(): WeiDOMProps;
  getHintProps(): WeiDOMProps;
  getToolbarProps(): WeiDOMProps;
  getSubmitProps(): WeiDOMProps;
}

/** What Core reads off a key event to know an input method is composing. */
interface CompositionFields {
  isComposing?: unknown;
  keyCode?: unknown;
  nativeEvent?: { isComposing?: unknown; keyCode?: unknown } | null;
  shiftKey?: unknown;
  ctrlKey?: unknown;
  metaKey?: unknown;
  altKey?: unknown;
}

/**
 * Whether a key event belongs to an input method's composition (D12): `isComposing`, or the
 * `keyCode` 229 a browser gives every key an input method takes — Safari's committing Enter too,
 * which comes after `compositionend` with `isComposing` false. A runtime's wrapped event is read
 * through its `nativeEvent` as well.
 */
export function isComposingKey(event: WeiUIEvent): boolean {
  const fields = event as WeiUIEvent & CompositionFields;
  return (
    fields.isComposing === true ||
    fields.keyCode === 229 ||
    fields.nativeEvent?.isComposing === true ||
    fields.nativeEvent?.keyCode === 229
  );
}

const flag = (event: WeiUIEvent, name: "shiftKey" | "ctrlKey" | "metaKey" | "altKey") =>
  (event as WeiUIEvent & CompositionFields)[name] === true;

/** `text` written over `selection` of `value`, the selection kept inside the text. */
export function editText(value: string, selection: PromptSelection, text: string): PromptEdit {
  const start = Math.max(0, Math.min(selection.start, selection.end, value.length));
  const end = Math.min(value.length, Math.max(selection.start, selection.end, start));
  return {
    start,
    end,
    text,
    value: value.slice(0, start) + text + value.slice(end),
    caret: start + text.length,
  };
}

const isThenable = (value: unknown): value is PromiseLike<unknown> =>
  typeof value === "object" &&
  value !== null &&
  typeof (value as { then?: unknown }).then === "function";

export function createPromptInputController(options: PromptInputOptions): PromptInputController {
  const ids = createIds("prompt-input", options.id);
  const text = aiTextFor(options);
  const store = createStore<{ value: string; composing: boolean }>({
    value: options.defaultValue ?? "",
    composing: false,
  });
  const textarea = createTextareaController({
    autosize: true,
    minRows: () => live(options.minRows ?? 1),
    maxRows: () => live(options.maxRows ?? 8),
  });
  const getValue = () => options.value?.() ?? store.getState().value;
  const disabled = () => live(options.disabled ?? false);
  const streaming = () => live(options.streaming ?? false);
  // "A response is in progress" is said once per response: the next one may say it again.
  let busySaid = false;
  const isStreaming = () => {
    const now = streaming();
    if (!now) busySaid = false;
    return now;
  };

  const setValue = (value: string) => {
    if (value === getValue()) return;
    if (options.value?.() === undefined) updateStore(store, { value });
    options.onValueChange?.(value);
  };

  const getSubmitState = (): PromptSubmitState => {
    if (isStreaming()) return "streaming";
    if (disabled() || live(options.attachmentsPending ?? false)) return "blocked";
    return getValue().trim() !== "" || live(options.attached ?? false) ? "ready" : "empty";
  };

  const announceBusy = () => {
    if (busySaid) return;
    busySaid = true;
    announceThrough(options.announcer, "PromptInput", text("prompt.busy"));
  };

  const submit = (override?: string): boolean => {
    if (disabled() || live(options.attachmentsPending ?? false)) return false;
    if (isStreaming() && !live(options.submitWhileStreaming ?? false)) {
      announceBusy();
      return false;
    }
    const draft = override === undefined;
    const value = override ?? getValue();
    if (value.trim() === "" && !(draft && live(options.attached ?? false))) return false;
    // A throw leaves the text where it was: nothing is cleared before the owner has taken it.
    const result = options.onSubmit(value);
    if (result === false) return false;
    if (draft && live(options.clearOnSubmit ?? true)) {
      setValue("");
      if (isThenable(result)) {
        const giveBack = () => {
          if (getValue() === "") setValue(value);
        };
        result.then(
          (outcome) => {
            if (outcome === false) giveBack();
          },
          (error: unknown) => {
            giveBack();
            throw error;
          },
        );
      }
    }
    return true;
  };

  const stop = () => {
    if (isStreaming()) options.onStop?.();
  };

  const keydown = (event: WeiUIEvent) => {
    if (store.getState().composing || isComposingKey(event)) return;
    if (event.key !== "Enter") return;
    const mod = flag(event, "ctrlKey") || flag(event, "metaKey");
    if (flag(event, "altKey")) return;
    if (!mod && (flag(event, "shiftKey") || live(options.submitKey ?? "enter") === "mod-enter"))
      return;
    // Enter never adds a line where it sends, whether or not this one could.
    prevent(event);
    submit();
  };

  let snapshot: PromptInputState | undefined;
  const getState = (): PromptInputState => {
    const value = getValue();
    const { composing } = store.getState();
    const submitState = getSubmitState();
    if (
      snapshot === undefined ||
      snapshot.value !== value ||
      snapshot.composing !== composing ||
      snapshot.submitState !== submitState
    )
      snapshot = { value, composing, submitState };
    return snapshot;
  };

  const hintText = () =>
    text(
      live(options.submitKey ?? "enter") === "mod-enter" ? "prompt.hintModEnter" : "prompt.hint",
    );

  return {
    getState,
    subscribe: (listener) => store.subscribe(() => listener(getState())),
    getValue,
    setValue,
    getSubmitState,
    submit,
    stop,
    insertText: (inserted, selection) => {
      const value = getValue();
      const edit = editText(
        value,
        selection ?? { start: value.length, end: value.length },
        inserted,
      );
      setValue(edit.value);
      return edit;
    },
    fit: (metrics) => textarea.fit(metrics),
    getHintText: hintText,
    getRootProps: () => ({
      attributes: {
        ...semanticPart("prompt-input", "root", { state: getSubmitState() }),
        id: ids.root,
        "aria-label": text("prompt.form"),
        "data-disabled": disabled() ? "" : undefined,
      },
      listeners: {
        submit: (event) => {
          prevent(event);
          submit();
        },
      },
    }),
    getTextareaProps: () => {
      const max = live(options.maxLength);
      return {
        attributes: {
          ...semanticPart("prompt-input", "textarea", { state: getSubmitState() }),
          id: ids.part("textarea"),
          "aria-label": live(options.label) ?? text("prompt.label"),
          "aria-describedby": ids.part("hint"),
          enterkeyhint: "send",
          rows: live(options.minRows ?? 1),
          maxlength: max,
          value: getValue(),
          // Disabled keeps the draft focusable and read: read-only, and said to be disabled.
          readonly: disabled() || undefined,
          "aria-disabled": disabled() ? "true" : undefined,
          "data-composing": store.getState().composing ? "" : undefined,
        },
        style: {
          "--wui-prompt-min-rows": live(options.minRows ?? 1),
          "--wui-prompt-max-rows": live(options.maxRows ?? 8),
        },
        listeners: {
          keydown,
          compositionstart: () => updateStore(store, { composing: true }),
          compositionend: () => updateStore(store, { composing: false }),
          blur: () => updateStore(store, { composing: false }),
          input: (event) => {
            const typed = fieldValue(event.currentTarget);
            if (typed !== undefined && !disabled()) setValue(typed);
          },
        },
      };
    },
    getHintProps: () => ({
      attributes: { ...semanticPart("prompt-input", "hint"), id: ids.part("hint") },
    }),
    getToolbarProps: () => ({ attributes: semanticPart("prompt-input", "toolbar") }),
    getSubmitProps: () => {
      const state = getSubmitState();
      const stopping = state === "streaming";
      const inert = state === "empty" || state === "blocked";
      return {
        attributes: {
          ...semanticPart("prompt-input", "submit", { state }),
          id: ids.part("submit"),
          type: stopping ? "button" : "submit",
          "aria-label": text(stopping ? "prompt.stop" : "prompt.send"),
          "aria-disabled": inert ? "true" : undefined,
        },
        listeners: {
          click: (event) => {
            if (stopping) {
              prevent(event);
              stop();
            } else if (inert) prevent(event);
          },
        },
      };
    },
  };
}
