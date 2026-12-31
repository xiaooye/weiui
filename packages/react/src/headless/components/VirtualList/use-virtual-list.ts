import {
  createVirtualListController,
  type RowKey,
  type ScrollAreaController,
  type VirtualListController,
} from "@weiui/core";
import { useCoreController, useLatest, useSubscribedAtOnce } from "../../hooks/use-core-controller";
import { readDirection } from "../../utils/page";

export interface UseVirtualListOptions {
  /** How many rows there are. */
  count: number;
  /**
   * What tells the row at an index from every other, wherever it stands: its ID. Rows that come in
   * before the others are then known as new. @default its index
   */
  getKey?: (index: number) => RowKey;
  /**
   * How tall a row is, in pixels, until it has been on the page: a guess for all, or a function of
   * its index and the width of its lane. The nearer, the steadier the scroll bar. @default 48
   */
  estimateSize?: number | ((index: number, laneWidth: number) => number);
  /** How many lanes the rows stand in. Without it, as many as `minLaneWidth` lets in, or one. */
  lanes?: number;
  /** The least a lane is wide, in pixels: there are as many as fit. */
  minLaneWidth?: number;
  /** The most lanes `minLaneWidth` makes. */
  maxLanes?: number;
  /** The room between two lanes, in pixels. @default 0 */
  gap?: number;
  /** The room between two rows, in pixels. @default `gap` */
  rowGap?: number;
  /**
   * Whether the row at an index is a heading: it takes all lanes, the rows after it start level, and
   * it stays at the top of the view for as long as they show.
   */
  isHeading?: (index: number) => boolean;
  /** Whether the row at an index takes all lanes and goes with the others: a large first card. */
  isWide?: (index: number) => boolean;
  /** How many screens of rows are on the page above the view, and below it. @default 1 */
  overscan?: number;
  /** What the rows are, for a screen reader. */
  label?: string;
  /** The scroll area it is in. */
  area?: ScrollAreaController;
  /**
   * Called as the rows on the page come within a few of the last: time to load more. Once for each
   * `count`.
   */
  onReachEnd?: () => void;
}

/**
 * Core's virtual list, bound to the calling component: it renders again when other rows have to be
 * on the page, and the controller always reads the options of the latest render. The component
 * calls `observe` with its element once that is on the page, and `rendered` when `getRevision()`
 * has changed, both in a layout effect.
 */
export function useVirtualList(options: UseVirtualListOptions): VirtualListController {
  const latest = useLatest(options);
  const [controller] = useCoreController(() =>
    createVirtualListController({
      count: () => latest.current.count,
      onReachEnd: () => latest.current.onReachEnd?.(),
      // Read as they are now: a list without keys goes by its indices.
      get getKey() {
        return latest.current.getKey;
      },
      get estimateSize() {
        return latest.current.estimateSize;
      },
      lanes: () => latest.current.lanes,
      minLaneWidth: () => latest.current.minLaneWidth,
      maxLanes: () => latest.current.maxLanes,
      gap: () => latest.current.gap ?? 0,
      rowGap: () => latest.current.rowGap,
      get isHeading() {
        return latest.current.isHeading;
      },
      get isWide() {
        return latest.current.isWide;
      },
      overscan: () => latest.current.overscan ?? 1,
      label: () => latest.current.label,
      area: () => latest.current.area,
      direction: readDirection,
    }),
  );
  useSubscribedAtOnce();
  return controller;
}
