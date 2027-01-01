// Generated from packages/core/src/blueprint/components/scroll-area.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated 66080df2c9520e97
import type { ScrollAxis, ScrollFollow, ScrollPlace, ScrollPull, SpacingInset } from "@weiui/core";
import type { Snippet } from "svelte";
import type { SvelteHTMLElements } from "svelte/elements";

/**
 * A part of the page that scrolls by itself. It fills the height it is given, and remembers which
 * item its reader was at.
 */
export interface ScrollAreaProps
  extends Omit<
    SvelteHTMLElements["div"],
    | "children"
    | "axis"
    | "restoreKey"
    | "anchor"
    | "pull"
    | "onPull"
    | "reachMargin"
    | "follow"
    | "label"
    | "inset"
    | "gap"
    | "insetBlock"
    | "align"
    | "itemHeight"
    | "itemWidth"
    | "maxHeight"
    | "fade"
    | "fadeSize"
    | "gutter"
    | "snap"
    | "controls"
    | "onAnchor"
    | "onReachEnd"
    | "onFollowChange"
  > {
  /** Which way it scrolls. */
  axis?: ScrollAxis;
  /**
   * Remembers where its reader was under this name, until the page is left: an area that comes
   * back, or is given the name again, begins there. With another name, or none, it holds
   * something else, which begins at its top. `anchor` is used over it.
   */
  restoreKey?: string;
  /**
   * Where it begins: with this item, this far from the top. Given another one later, it goes
   * there at once, unless that is the one `onAnchor` last told: the reader is there already.
   */
  anchor?: ScrollPlace | null;
  /** What a finger does that pulls it down from its top; `onPull` is called for it. */
  pull?: ScrollPull;
  /**
   * Called when a pull was long enough, with what it asks for. For `refresh`, the sign at the top
   * stays until the promise this gives back is settled.
   */
  onPull?: (pull: ScrollPull) => unknown;
  /** How much is left to scroll, in pixels, as `onReachEnd` is called. */
  reachMargin?: number;
  /**
   * Keeps this item in view, by its key in a VirtualList or its `data-keep`. It stops as soon as
   * the reader scrolls, until `follow` is taken away and given again.
   */
  follow?: ScrollFollow | null;
  /** What it holds. A screen reader finds an area with a name as a region of the page. */
  label?: string;
  /**
   * The room between its sides and what it holds: a step of the spacing scale for both, or two
   * for its start and its end (`[5, 2.5]`; as an attribute, `"5 2.5"`). The scroll bar stays at
   * the edge.
   */
  inset?: SpacingInset;
  /**
   * With `axis="x"`, a lane: its children stand side by side, this far apart (a step of the
   * spacing scale), and the arrow keys go from one to the next.
   */
  gap?: 0 | 0.5 | 1 | 1.5 | 2 | 2.5 | 3 | 3.5 | 4 | 5 | 6 | 8 | 10 | 12 | 16 | 20 | 24;
  /**
   * The room over and under the items of a lane, a step of the spacing scale or two: for their
   * shadows and focus rings, which are cut at its edge.
   */
  insetBlock?: SpacingInset;
  /**
   * How the items of a lane stand beside each other, each as tall as it is. Default: all as tall
   * as the tallest.
   */
  align?: "start" | "center" | "end";
  /**
   * With itemWidth, about how tall the items of a lane are, pixels or a CSS length: those out of
   * sight are then left undrawn and keep that room, so that a long lane costs what a short one
   * does and its height is steady.
   */
  itemHeight?: string | number;
  /**
   * How wide each item of a lane is: pixels, or a CSS length (`80cqi` is 80% of the area,
   * `min(80cqi, 18rem)` at most 18rem). Default: each as wide as it is.
   */
  itemWidth?: string | number;
  /**
   * Its height is that of what it holds, up to this: pixels, or a CSS length. Default: it fills
   * what it stands in.
   */
  maxHeight?: string | number;
  /** Whether what goes on past an edge fades out towards it. */
  fade?: boolean;
  /**
   * How far from the edge it begins to fade: a step of the spacing scale. Default: 1.5rem at the
   * top and the bottom; along the line a quarter of the area, 7rem at most.
   */
  fadeSize?: 0 | 0.5 | 1 | 1.5 | 2 | 2.5 | 3 | 3.5 | 4 | 5 | 6 | 8 | 10 | 12 | 16 | 20 | 24;
  /**
   * Whether it keeps the room of its scroll bar where nothing is left to scroll, so that what it
   * holds stays where it is as it becomes longer or shorter.
   */
  gutter?: boolean;
  /**
   * Where it comes to rest: `start` with an item at its start; `center` with one of its children
   * at a time, each as large as the view, and no scroll bar.
   */
  snap?: "start" | "center";
  /** Whether an area that scrolls along the line has a button at each end, for a mouse. */
  controls?: boolean;
  onAnchor?: (place: ScrollPlace) => void;
  onReachEnd?: () => void;
  onFollowChange?: (following: boolean) => void;
  /** The content. */
  children?: Snippet;
}
