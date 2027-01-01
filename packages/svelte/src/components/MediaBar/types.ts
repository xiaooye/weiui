// Generated from packages/core/src/blueprint/components/media-bar.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated 9d4beff675c99ad7
import type { Snippet } from "svelte";
import type { SvelteHTMLElements } from "svelte/elements";

/**
 * What plays, at the foot of an application, in an AppShellDock or anywhere. `onOpen` answers a
 * press on it, `onPrevious` and `onNext` a swipe sideways; give buttons for them too, since not
 * everyone can swipe.
 */
export interface MediaBarProps
  extends Omit<
    SvelteHTMLElements["div"],
    | "children"
    | "position"
    | "duration"
    | "rate"
    | "trackKey"
    | "formatValueText"
    | "title"
    | "description"
    | "openLabel"
    | "coverSize"
    | "showTime"
    | "onOpen"
    | "onPrevious"
    | "onNext"
    | "onSeek"
    | "cover"
    | "aside"
    | "middle"
  > {
  /** Where it was, in seconds, as it last started, stopped or jumped. It goes on by itself. */
  position?: number;
  /** How long it is, in seconds. */
  duration?: number;
  /** How fast it goes: 1 while it plays, 0 while it stands. */
  rate?: number;
  /**
   * Which one plays: with another the clock is set anew, though it begins where the last one did.
   */
  trackKey?: string | number;
  /** A time on its line as a screen reader says it: "1 minute 24 of 3 minutes 58". */
  formatValueText?: (seconds: number) => string;
  /** What plays. A snippet can stand in for the text. */
  title?: string | Snippet;
  /** Whose it is: a fainter line under it. A snippet can stand in for the text. */
  description?: string | Snippet;
  /** What a press on it does, read after its name ("open the player"). */
  openLabel?: string;
  /** How wide its cover is, in pixels. */
  coverSize?: number;
  /** How much has gone by and how long it is, where there is room. */
  showTime?: boolean;
  onOpen?: () => void;
  onPrevious?: () => void;
  onNext?: () => void;
  onSeek?: (seconds: number) => void;
  /** The content of its cover slot. */
  cover?: Snippet;
  /** The content of its aside slot. */
  aside?: Snippet;
  /** The content of its middle slot. */
  middle?: Snippet;
  /** The content. */
  children?: Snippet;
}
