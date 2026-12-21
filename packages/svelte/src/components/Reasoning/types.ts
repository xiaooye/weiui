// Generated from packages/core/src/blueprint/components/ai/reasoning.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated 162b1dc8845ca9ee
import type { Snippet } from "svelte";
import type { SvelteHTMLElements } from "svelte/elements";

export interface ReasoningProps
  extends Omit<
    SvelteHTMLElements["div"],
    | "children"
    | "id"
    | "streaming"
    | "startedAt"
    | "duration"
    | "redacted"
    | "open"
    | "defaultOpen"
    | "onOpenChange"
    | "child"
  > {
  /** The ID its parts' IDs are derived from. Generated when absent. */
  id?: string;
  /** Whether the model is still thinking. */
  streaming?: boolean;
  /** When it started, in epoch milliseconds: the elapsed count starts there. */
  startedAt?: number;
  /** How long it took, in milliseconds, once known (`ReasoningPart.durationMs`). */
  duration?: number;
  /** Whether the provider withheld some of it. */
  redacted?: boolean;
  /**
   * The owner's open, while it holds one: shown as given, and changes are only reported.
   * `bind:open`.
   */
  open?: boolean;
  /** The open at first, while it holds its own state. */
  defaultOpen?: boolean;
  /** Called with the open an interaction asks for. */
  onOpenChange?: (open: boolean) => void;
  /** The content. */
  children?: Snippet;
  /**
   * Renders the consumer's own element in place of the part's, given the part's props to spread
   * on it.
   */
  child?: Snippet<[{ props: Record<string, unknown> }]>;
}

/**
 * Named "Thinking" while it streams, "Thought for 12 seconds" once done; the ticking count is for
 * the eye.
 */
export interface ReasoningTriggerProps extends Omit<SvelteHTMLElements["button"], "children"> {}

/** The reasoning, rendered only while open; busy while it streams. */
export interface ReasoningContentProps extends Omit<SvelteHTMLElements["div"], "children"> {
  /** The content. */
  children?: Snippet;
}
