// Generated from packages/core/src/blueprint/components/ai/prompt-input.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated b9a851f545caa24b
import type { PromptSubmitDetails } from "@weiui/core/ai";
import type { Snippet } from "svelte";
import type { SvelteHTMLElements } from "svelte/elements";

/**
 * Its `submit` listener (`@submit`) is handed the text and `{ attachments }`; its answer `false`
 * vetoes the send, and a promise that rejects or resolves to `false` gives the text back.
 */
export interface PromptInputProps
  extends Omit<
    SvelteHTMLElements["form"],
    | "children"
    | "id"
    | "value"
    | "defaultValue"
    | "label"
    | "onSubmit"
    | "streaming"
    | "submitWhileStreaming"
    | "submitKey"
    | "attached"
    | "attachmentsPending"
    | "minRows"
    | "maxRows"
    | "maxLength"
    | "disabled"
    | "clearOnSubmit"
    | "onValueChange"
    | "onStop"
    | "child"
  > {
  /** The ID its parts' IDs are derived from. Generated when absent. */
  id?: string;
  /**
   * The owner's value, while it holds one: shown as given, and changes are only reported.
   * `bind:value`.
   */
  value?: string;
  /** The value at first, while it holds its own state. */
  defaultValue?: string;
  /** The textarea's accessible name. */
  label?: string;
  /**
   * Sends the text, with the attachments of its `attachments`. It may answer `false` to veto the
   * send: the text stays as it is. A promise is waited on: if it rejects or resolves to `false`,
   * the text comes back into a textarea that is still empty. Anything else is a send, and so is
   * no `onSubmit` at all: a send that is done at once, as a form without a handler is.
   */
  onSubmit?: (value: string, details: PromptSubmitDetails) => unknown;
  /** A response is streaming: the button is Stop, and sending waits. */
  streaming?: boolean;
  /** Enter sends even while a response streams. */
  submitWhileStreaming?: boolean;
  submitKey?: "enter" | "mod-enter";
  /** Files are attached: a prompt with no text may be sent. */
  attached?: boolean;
  /** Attachments are still uploading: sending waits. */
  attachmentsPending?: boolean;
  minRows?: number;
  maxRows?: number;
  maxLength?: number;
  /** Nothing can be typed or sent; the text stays readable and focusable. */
  disabled?: boolean;
  /** The text is emptied once it is sent. */
  clearOnSubmit?: boolean;
  /** Called with the value an interaction asks for. */
  onValueChange?: (value: string) => void;
  onStop?: () => void;
  /** The content. */
  children?: Snippet;
  /**
   * Renders the consumer's own element in place of the part's, given the part's props to spread
   * on it.
   */
  child?: Snippet<[{ props: Record<string, unknown> }]>;
}

/**
 * Named, described by the hint, sending on Enter. It renders the visually hidden hint after
 * itself unless `hint` is false.
 */
export interface PromptInputTextareaProps
  extends Omit<SvelteHTMLElements["textarea"], "children" | "hint"> {
  /** Render the hint after the textarea. */
  hint?: boolean;
}

/**
 * How to send, visually hidden: the textarea's description ("Enter to send, Shift+Enter for a new
 * line"). The textarea renders it; render it yourself only with `hint` false on the textarea.
 */
export interface PromptInputHintProps extends Omit<SvelteHTMLElements["div"], "children"> {
  /** The content. */
  children?: Snippet;
}

/** The row under the textarea: attach and voice at its start, Send/Stop at its end. */
export interface PromptInputToolbarProps
  extends Omit<SvelteHTMLElements["div"], "children" | "child"> {
  /** The content. */
  children?: Snippet;
  /**
   * Renders the consumer's own element in place of the part's, given the part's props to spread
   * on it.
   */
  child?: Snippet<[{ props: Record<string, unknown> }]>;
}

/**
 * Send, and Stop while a response streams: named "Send message" or "Stop response" whatever its
 * content (an icon).
 */
export interface PromptInputSubmitProps extends Omit<SvelteHTMLElements["button"], "children"> {
  /** The content. */
  children?: Snippet;
}
