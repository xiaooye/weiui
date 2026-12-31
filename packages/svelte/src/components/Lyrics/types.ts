// Generated from packages/core/src/blueprint/components/lyrics.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated 1cfc26aadc181700
import type { LyricsLine } from "@weiui/core";
import type { Snippet } from "svelte";
import type { SvelteHTMLElements } from "svelte/elements";

/**
 * The words of a song in the height it is given: the line that is sung stays where the eye is
 * until the reader scrolls. It goes on by itself from `position` at `rate`: give it a new
 * position only as the song starts, stops or jumps, and another `trackKey` for another song.
 */
export interface LyricsProps
  extends Omit<
    SvelteHTMLElements["div"],
    | "children"
    | "lines"
    | "position"
    | "rate"
    | "trackKey"
    | "offset"
    | "eye"
    | "label"
    | "foundLine"
    | "large"
    | "onSeek"
    | "onFollowChange"
    | "onEyeLineChange"
  > {
  /** The lines, in the order they are sung. */
  lines: readonly LyricsLine[];
  /** Where the song was, in seconds, as it last started, stopped or jumped. */
  position?: number;
  /** How fast it goes: 1 while it plays, 0 while it stands. It goes on by itself. */
  rate?: number;
  /**
   * Which one plays: with another the clock is set anew, though it begins where the last one did.
   */
  trackKey?: string | number;
  /** How much later than it says each line is sung, in seconds; earlier below 0. */
  offset?: number;
  /** How far down the view the line that is sung stays, from 0 to 1. */
  eye?: number;
  /** What it is, for a screen reader. */
  label?: string;
  /**
   * The place of the line a reader looked for, from 0: brought to where the eye is, and marked.
   * The line that is sung is let go of.
   */
  foundLine?: number;
  /** Larger letters, for a page of their own. */
  large?: boolean;
  onSeek?: (position: number) => void;
  onFollowChange?: (following: boolean) => void;
  onEyeLineChange?: (line: number | undefined) => void;
  /** The content. */
  children?: Snippet;
}
