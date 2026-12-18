// Generated from packages/core/src/blueprint/components/ai/message-feedback.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated 9165b4b9dec08fc6
import type { CollectionItem } from "@weiui/core";
import type { FeedbackValue, MessageFeedbackSubmission } from "@weiui/core/ai";
import type { Snippet } from "svelte";
import type { SvelteHTMLElements } from "svelte/elements";

/**
 * Its buttons are named "Good response" and "Bad response"; the `upIcon` and `downIcon` slots
 * replace their icons, its content the reason form.
 */
export interface MessageFeedbackProps
  extends Omit<
    SvelteHTMLElements["div"],
    | "children"
    | "id"
    | "value"
    | "defaultValue"
    | "reasons"
    | "askReasonFor"
    | "comment"
    | "onValueChange"
    | "onSubmit"
    | "upIcon"
    | "downIcon"
  > {
  /** The ID its parts' IDs are derived from. Generated when absent. */
  id?: string;
  /**
   * The owner's value, while it holds one: shown as given, and changes are only reported.
   * `bind:value`.
   */
  value?: FeedbackValue;
  /** The value at first, while it holds its own state. */
  defaultValue?: FeedbackValue;
  /** Ready-made reasons to choose from. */
  reasons?: readonly CollectionItem[];
  /** Which value asks for a reason. */
  askReasonFor?: "down" | "both" | "none";
  /** Whether the form has a comment field. */
  comment?: boolean;
  /** Called with the value an interaction asks for. */
  onValueChange?: (value: FeedbackValue) => void;
  onSubmit?: (submission: MessageFeedbackSubmission) => void;
  /** The content of its upIcon slot. */
  upIcon?: Snippet;
  /** The content of its downIcon slot. */
  downIcon?: Snippet;
  /** The content. */
  children?: Snippet;
}

/**
 * The reason form: ready-made reasons as toggle buttons, a comment, and Send. Shown when asked
 * for.
 */
export interface MessageFeedbackReasonsProps extends Omit<SvelteHTMLElements["div"], "children"> {}
