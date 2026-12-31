// Generated from packages/core/src/blueprint/components/virtual-list.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated 5af5496fb091189f
import type { lastMove, RowKey, VirtualItem } from "@weiui/core";
import type { Snippet } from "svelte";
import type { SvelteHTMLElements } from "svelte/elements";

/**
 * A list of hundreds or thousands of rows, of which only those near the view are on the page. It
 * stands in a ScrollArea. Listened to, `reorder` lets a row be dragged by the `handle` of its
 * ListItem.
 */
export interface VirtualListProps
  extends Omit<
    SvelteHTMLElements["div"],
    | "children"
    | "count"
    | "getKey"
    | "estimateSize"
    | "lanes"
    | "minLaneWidth"
    | "maxLanes"
    | "gap"
    | "rowGap"
    | "isHeading"
    | "isWide"
    | "overscan"
    | "label"
    | "onReachEnd"
    | "onReorder"
  > {
  /** How many rows there are. */
  count: number;
  /**
   * What tells the row at an index from every other, wherever it stands: its ID. Rows that come
   * in before the others are then known as new.
   */
  getKey?: (index: number) => RowKey;
  /**
   * How tall a row is, in pixels, until it has been on the page: a guess for all, or a function
   * of its index and the width of its lane. The nearer, the steadier the scroll bar.
   */
  estimateSize?: number | ((index: number, laneWidth: number) => number);
  /** How many lanes the rows stand in. Without it, as many as `minLaneWidth` lets in, or one. */
  lanes?: number;
  /** The least a lane is wide, in pixels: there are as many as fit. */
  minLaneWidth?: number;
  /** The most lanes `minLaneWidth` makes. */
  maxLanes?: number;
  /** The room between two lanes, in pixels. */
  gap?: number;
  /** The room between two rows, in pixels. */
  rowGap?: number;
  /**
   * Whether the row at an index is a heading: it takes all lanes, the rows after it start level,
   * and it stays at the top of the view for as long as they show.
   */
  isHeading?: (index: number) => boolean;
  /**
   * Whether the row at an index takes all lanes, a large first card in a wall: the rows after it
   * start level. Unlike a heading it goes with the others.
   */
  isWide?: (index: number) => boolean;
  /** How many screens of rows are on the page above the view, and below it. */
  overscan?: number;
  /** What the rows are, for a screen reader. */
  label?: string;
  onReachEnd?: () => void;
  onReorder?: (detail: ReturnType<typeof lastMove>) => void;
  /** The content. */
  children?: Snippet<
    [
      {
        index: NonNullable<
          NonNullable<readonly VirtualItem[]> extends readonly (infer Each)[] ? Each : unknown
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
