// Generated from packages/core/src/blueprint/components/ai/response-error.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated 99943587e0e6d995
import type { Snippet } from "svelte";
import type { SvelteHTMLElements } from "svelte/elements";

export interface ResponseErrorProps
  extends Omit<
    SvelteHTMLElements["div"],
    | "children"
    | "id"
    | "title"
    | "message"
    | "details"
    | "retryable"
    | "retrying"
    | "announce"
    | "open"
    | "defaultOpen"
    | "headingLevel"
    | "onOpenChange"
    | "onRetry"
  > {
  /** The ID its parts' IDs are derived from. Generated when absent. */
  id?: string;
  title?: string;
  message?: string;
  /** Technical details, shown as text behind a disclosure. */
  details?: string;
  /** Whether Retry is offered. */
  retryable?: boolean;
  /** Whether a retry is under way (the owner's). */
  retrying?: boolean;
  /**
   * Whether it announces itself, assertively, when it appears. Off by default: the message's
   * error status has already been announced.
   */
  announce?: boolean;
  /**
   * The owner's open, while it holds one: shown as given, and changes are only reported.
   * `bind:open`.
   */
  open?: boolean;
  /** The open at first, while it holds its own state. */
  defaultOpen?: boolean;
  /** The heading's level. */
  headingLevel?: 2 | 3 | 4 | 5 | 6;
  /** Called with the open an interaction asks for. */
  onOpenChange?: (open: boolean) => void;
  onRetry?: () => void;
  /** The content. */
  children?: Snippet;
}

/**
 * Retry: `aria-disabled` and "Retrying" while under way. When it goes while focused (the retry
 * worked), focus moves to the closest message `article`.
 */
export interface ResponseErrorRetryProps extends Omit<SvelteHTMLElements["button"], "children"> {}

/** A "Details" disclosure over the technical details (its content), shown as text. */
export interface ResponseErrorDetailsProps extends Omit<SvelteHTMLElements["pre"], "children"> {
  /** The content. */
  children?: Snippet;
}
