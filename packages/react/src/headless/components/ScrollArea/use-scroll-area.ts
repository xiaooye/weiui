import {
  createScrollAreaController,
  type ScrollAreaController,
  type ScrollAxis,
  type ScrollFollow,
  type ScrollPlace,
  type ScrollPull,
} from "@weiui/core";
import { useCoreController, useLatest, useSubscribedAtOnce } from "../../hooks/use-core-controller";

export interface UseScrollAreaOptions {
  /** Which way it scrolls: up and down (`y`), or along the line (`x`). @default "y" */
  axis?: ScrollAxis;
  /** What it holds: its name for a screen reader, which then finds it as a region of the page. */
  label?: string;
  /** The ID of the element that names it. */
  labelledBy?: string;
  /**
   * Remembers where its reader was under this name, until the page is left: an area that comes
   * back, or is given the name again, begins there. `anchor` is used over it.
   */
  restoreKey?: string;
  /**
   * Where it begins: with this item, this far from the top. Given another one later, it goes there
   * at once, unless that is the one `onAnchor` last told: the reader is there already.
   */
  anchor?: ScrollPlace | null;
  /** Called with where the reader is, each time the scrolling stops and as the area goes. */
  onAnchor?: (place: ScrollPlace) => void;
  /** What a finger does that pulls it down from its top; `onPull` is called for it. */
  pull?: ScrollPull;
  /**
   * Called when a pull was long enough, with what it asks for. For `refresh`, the sign at the top
   * stays until the promise this gives back is settled.
   */
  onPull?: (pull: ScrollPull) => unknown;
  /**
   * Called when little is left to scroll to, the time to add more: once for what it holds, and again
   * as the reader comes back from farther up.
   */
  onReachEnd?: () => void;
  /** How little that is, in pixels. @default 1200 */
  reachMargin?: number;
  /** It holds items side by side: the arrow keys go from one to the next. */
  lane?: boolean;
  /**
   * Keeps this item in view, by its key in a VirtualList or its `data-keep`. It stops as soon as the
   * reader scrolls, until `follow` is taken away and given again.
   */
  follow?: ScrollFollow | null;
  /** Called with `false` when the reader scrolls away from what is followed. */
  onFollowChange?: (following: boolean) => void;
}

/**
 * Core's scroll area, bound to the calling component: it renders again as the reader comes to an
 * end or leaves it, not as they scroll, and the controller always reads the options of the latest
 * render. The component calls `observe` with what scrolls and what it holds once they are on the
 * page, and `sync` when `getRules()` has changed, both in a layout effect.
 */
export function useScrollArea(options: UseScrollAreaOptions = {}): ScrollAreaController {
  const latest = useLatest(options);
  const [controller] = useCoreController(() =>
    createScrollAreaController({
      axis: () => latest.current.axis ?? "y",
      label: () => latest.current.label,
      labelledBy: () => latest.current.labelledBy,
      restoreKey: () => latest.current.restoreKey,
      anchor: () => latest.current.anchor,
      onAnchor: (place) => latest.current.onAnchor?.(place),
      pull: () => latest.current.pull,
      onPull: (pull) => latest.current.onPull?.(pull),
      onReachEnd: () => latest.current.onReachEnd?.(),
      reachMargin: () => latest.current.reachMargin ?? 1200,
      lane: () => latest.current.lane ?? false,
      follow: () => latest.current.follow,
      onFollowChange: (following) => latest.current.onFollowChange?.(following),
    }),
  );
  useSubscribedAtOnce();
  return controller;
}
