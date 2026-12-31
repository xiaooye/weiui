// Generated from packages/core/src/blueprint/components/media-viewer.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated bc571d2bb71f60e5
import type { MediaViewerItem, MediaViewerLayout, MediaViewerPanes, ViewerPage } from "@weiui/core";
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
    | "panes"
    | "scale"
    | "defaultScale"
    | "stripStep"
    | "stripSpeed"
    | "paused"
    | "overview"
    | "defaultOverview"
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
    | "pages"
    | "slideshow"
    | "onAtChange"
    | "onScaleChange"
    | "onOverviewChange"
    | "onPlayingChange"
    | "onClose"
    | "overlay"
    | "actions"
    | "caption"
    | "cell"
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
  /** Has `single` pages read in parts, in the order of reading, each as large as fits. */
  panes?: MediaViewerPanes;
  /**
   * The owner's scale, while it holds one: shown as given, and changes are only reported.
   * `bind:scale`.
   */
  scale?: number;
  /** How wide a strip is against its column, 0.5 to 4. */
  defaultScale?: number;
  /**
   * How far a press at a side scrolls a strip, as a share of the view: 0.5 for half a screen.
   * Where it is given, Page Up, Page Down and Space go as far.
   */
  stripStep?: number;
  /**
   * Has a strip go on by itself, at so many pixels a second. It waits while the reader touches
   * it, has a menu or the grid open, and stops at the end.
   */
  stripSpeed?: number;
  /** Has the strip and the slideshow wait for as long. */
  paused?: boolean;
  /**
   * The owner's overview, while it holds one: shown as given, and changes are only reported.
   * `bind:overview`.
   */
  overview?: boolean;
  /** Whether the grid of all pictures shows. */
  defaultOverview?: boolean;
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
  /** Shows the button that opens the grid of all pictures. */
  pages?: boolean;
  /** Shows the button that has it go on by itself. */
  slideshow?: boolean;
  /** Called with the at an interaction asks for. */
  onAtChange?: (at: number) => void;
  /** Called with the scale an interaction asks for. */
  onScaleChange?: (scale: number) => void;
  /** Called with the overview an interaction asks for. */
  onOverviewChange?: (overview: boolean) => void;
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
  /** The content of its cell slot. */
  cell?: Snippet<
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
