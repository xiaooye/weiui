// Generated from packages/core/src/blueprint/components/reader-progress.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated b7da5d054eab11c9
import type { SvelteHTMLElements } from "svelte/elements";

/**
 * The line at the foot of a reader: the chapter, how far it is, what is left, and all of the book
 * as a thread to pull.
 */
export interface ReaderProgressProps
  extends Omit<
    SvelteHTMLElements["div"],
    | "children"
    | "value"
    | "formatValue"
    | "onSeek"
    | "onPull"
    | "step"
    | "chapter"
    | "remaining"
    | "quiet"
  > {
  /** How far of all the reader is, 0 to 1. */
  value: number;
  /** What stands at a share of all: the name of its chapter. */
  formatValue?: (value: number) => string;
  /** The line was let go at a share of all. Without it, it cannot be pulled. */
  onSeek?: (value: number) => void;
  /** Called with where it is pulled to, and with nothing once it is let go. */
  onPull?: (value: number | undefined) => void;
  /** The least it is moved by, as a share of all: a chapter of two thousand is 0.0005. */
  step?: number;
  /** Which chapter it is. */
  chapter?: string;
  /** What is left, in words ("12 minutes left in this chapter"). */
  remaining?: string;
  /** Only the thread is left: while the reader reads undisturbed. */
  quiet?: boolean;
}
