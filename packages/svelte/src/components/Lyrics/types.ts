// Generated from packages/core/src/blueprint/components/lyrics.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated a9f335950fd94b03
import type { LyricsLine } from "@weiui/core";
import type { Snippet } from "svelte";
import type { SvelteHTMLElements } from "svelte/elements";

/**
 * The words of a song in the height it is given: the line that is sung stays where the eye is
 * until the reader scrolls. It goes on by itself from `position` at `rate`: give it a new
 * position only as the song starts, stops or jumps.
 */
export interface LyricsProps
  extends Omit<
    SvelteHTMLElements["div"],
    | "children"
    | "lines"
    | "position"
    | "rate"
    | "offset"
    | "eye"
    | "label"
    | "large"
    | "onSeek"
    | "onFollowChange"
  > {
  /** The lines, in the order they are sung. */
  lines: readonly LyricsLine[];
  /** Where the song was, in seconds, as it last started, stopped or jumped. */
  position?: number;
  /** How fast it goes: 1 while it plays, 0 while it stands. It goes on by itself. */
  rate?: number;
  /** How much later than it says each line is sung, in seconds; earlier below 0. */
  offset?: number;
  /** How far down the view the line that is sung stays, from 0 to 1. */
  eye?: number;
  /** What it is, for a screen reader. */
  label?: string;
  /** Larger letters, for a page of their own. */
  large?: boolean;
  onSeek?: (position: number) => void;
  onFollowChange?: (following: boolean) => void;
  /** The content. */
  children?: Snippet;
}
