// Generated from packages/core/src/blueprint/components/reader-progress.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated a057580735c162b4
import type { SvelteHTMLElements } from "svelte/elements";

/**
 * The line at the foot of a reader: the chapter, how far it is, what is left, and all of the book
 * as a thread to pull.
 */
export interface ReaderProgressProps
  extends Omit<
    SvelteHTMLElements["div"],
    "children" | "value" | "formatValue" | "onSeek" | "chapter" | "remaining" | "quiet"
  > {
  /** How far of all the reader is, 0 to 1. */
  value: number;
  /** What stands at a share of all: the name of its chapter. */
  formatValue?: (value: number) => string;
  /** The line was let go at a share of all. Without it, it cannot be pulled. */
  onSeek?: (value: number) => void;
  /** Which chapter it is. */
  chapter?: string;
  /** What is left, in words ("12 minutes left in this chapter"). */
  remaining?: string;
  /** Only the thread is left: while the reader reads undisturbed. */
  quiet?: boolean;
}
