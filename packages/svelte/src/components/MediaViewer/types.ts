// Generated from packages/core/src/blueprint/components/media-viewer.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated 2f089a1f67379c0c
import type { MediaViewerItem, MediaViewerLayout, ViewerPage } from "@weiui/core";
import type { Snippet } from "svelte";
import type { SvelteHTMLElements } from "svelte/elements";

/**
 * Pictures as large as the window: fingers, wheel and keys make one larger, move it, turn to the
 * next and pull it away. It stands in a Dialog of `size="screen"`.
 */
export interface MediaViewerProps
  extends Omit<
    SvelteHTMLElements["div"],
    | "children"
    | "items"
    | "at"
    | "defaultAt"
    | "layout"
    | "rtl"
    | "coverAlone"
    | "preload"
    | "playing"
    | "defaultPlaying"
    | "interval"
    | "tapSides"
    | "onTap"
    | "onPastEnd"
    | "origin"
    | "label"
    | "rail"
    | "scrubber"
    | "slideshow"
    | "onAtChange"
    | "onPlayingChange"
    | "onClose"
    | "overlay"
    | "actions"
    | "caption"
  > {
  items: readonly MediaViewerItem[];
  /**
   * The owner's at, while it holds one: shown as given, and changes are only reported. `bind:at`.
   */
  at?: number;
  /** The picture shown at first, by its place. */
  defaultAt?: number;
  layout?: MediaViewerLayout;
  /** Whether it is read from right to left: the next picture is at the left. */
  rtl?: boolean;
  /** In a spread, whether the first picture stands alone, as a cover does. */
  coverAlone?: boolean;
  /** How many pictures or spreads on either side are loaded ahead; 0 for none. */
  preload?: number;
  /**
   * The owner's playing, while it holds one: shown as given, and changes are only reported.
   * `bind:playing`.
   */
  playing?: boolean;
  /** Whether it goes on by itself. */
  defaultPlaying?: boolean;
  /** How long a picture shows then, in milliseconds. */
  interval?: number;
  /** Whether a press near a side turns, and only one in the middle shows or hides the bars. */
  tapSides?: boolean;
  /**
   * A single press on the pictures, at a share of the width and the height. Answering `true`
   * takes it over.
   */
  onTap?: (x: number, y: number) => boolean;
  /** A turn past the last picture (1), or before the first (-1): another chapter. */
  onPastEnd?: (way: 1 | -1) => void;
  /** The element a picture was opened from, which it comes out of and goes back into. */
  origin?: (item: MediaViewerItem, index: number) => unknown;
  /** What it is, for a screen reader. */
  label?: string;
  /** Shows a rail of small pictures, those near the one that is looked at. */
  rail?: boolean;
  /** Shows a line to go along all pictures on, for more than a few. */
  scrubber?: boolean;
  /** Shows the button that has it go on by itself. */
  slideshow?: boolean;
  /** Called with the at an interaction asks for. */
  onAtChange?: (at: number) => void;
  /** Called with the playing an interaction asks for. */
  onPlayingChange?: (playing: boolean) => void;
  onClose?: () => void;
  /** The content. */
  children?: Snippet<
    [
      {
        item: NonNullable<
          NonNullable<readonly ViewerPage[]> extends readonly (infer Each)[] ? Each : unknown
        > extends infer Each
          ? Each extends unknown
            ? "item" extends keyof Each
              ? Each["item"]
              : undefined
            : never
          : never;
        index: NonNullable<
          NonNullable<readonly ViewerPage[]> extends readonly (infer Each)[] ? Each : unknown
        > extends infer Each
          ? Each extends unknown
            ? "index" extends keyof Each
              ? Each["index"]
              : undefined
            : never
          : never;
      },
    ]
  >;
  /** The content of its overlay slot. */
  overlay?: Snippet<
    [
      {
        item: NonNullable<
          NonNullable<readonly ViewerPage[]> extends readonly (infer Each)[] ? Each : unknown
        > extends infer Each
          ? Each extends unknown
            ? "item" extends keyof Each
              ? Each["item"]
              : undefined
            : never
          : never;
        index: NonNullable<
          NonNullable<readonly ViewerPage[]> extends readonly (infer Each)[] ? Each : unknown
        > extends infer Each
          ? Each extends unknown
            ? "index" extends keyof Each
              ? Each["index"]
              : undefined
            : never
          : never;
      },
    ]
  >;
  /** The content of its actions slot. */
  actions?: Snippet<
    [
      {
        item: NonNullable<
          NonNullable<readonly ViewerPage[]> extends readonly (infer Each)[] ? Each : unknown
        > extends infer Each
          ? Each extends unknown
            ? "item" extends keyof Each
              ? Each["item"]
              : undefined
            : never
          : never;
        index: NonNullable<
          NonNullable<readonly ViewerPage[]> extends readonly (infer Each)[] ? Each : unknown
        > extends infer Each
          ? Each extends unknown
            ? "index" extends keyof Each
              ? Each["index"]
              : undefined
            : never
          : never;
      },
    ]
  >;
  /** The content of its caption slot. */
  caption?: Snippet<
    [
      {
        item: NonNullable<
          NonNullable<readonly ViewerPage[]> extends readonly (infer Each)[] ? Each : unknown
        > extends infer Each
          ? Each extends unknown
            ? "item" extends keyof Each
              ? Each["item"]
              : undefined
            : never
          : never;
        index: NonNullable<
          NonNullable<readonly ViewerPage[]> extends readonly (infer Each)[] ? Each : unknown
        > extends infer Each
          ? Each extends unknown
            ? "index" extends keyof Each
              ? Each["index"]
              : undefined
            : never
          : never;
      },
    ]
  >;
}
