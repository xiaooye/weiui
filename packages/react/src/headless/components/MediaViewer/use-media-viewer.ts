import {
  createMediaViewerController,
  type MediaViewerController,
  type MediaViewerItem,
  type MediaViewerLayout,
  type MediaViewerPanes,
  type ViewerPlace,
  type ViewerPlaceNow,
} from "@weiui/core";
import { useLocalizedOptions } from "../../../provider/config";
import { useCoreController, useLatest } from "../../hooks/use-core-controller";
import { useOwnerHeldDiagnostics } from "../../hooks/use-diagnostics";

export interface UseMediaViewerOptions {
  items: readonly MediaViewerItem[];
  /** The picture shown at first, by its place. @default 0 */
  defaultAt?: number;
  at?: number;
  onAtChange?: (at: number) => void;
  /** One after the other, two side by side, or one below the other. @default "single" */
  layout?: MediaViewerLayout;
  /** Whether it is read from right to left. */
  rtl?: boolean;
  /** In a spread, whether the first picture stands alone, as a cover does. */
  coverAlone?: boolean;
  /** How many pictures or spreads on either side are loaded ahead; 0 for none. @default 1 */
  preload?: number;
  /** Has `single` pages read in parts, in the order of reading. */
  panes?: MediaViewerPanes;
  defaultScale?: number;
  /** How wide a strip is against its column, 0.5 to 4. */
  scale?: number;
  onScaleChange?: (scale: number) => void;
  /** How far a press at a side scrolls a strip, as a share of the view. @default 0.85 */
  stripStep?: number;
  /** Has a strip go on by itself, at so many pixels a second. */
  stripSpeed?: number;
  /** Has the strip and the slideshow wait for as long. */
  paused?: boolean;
  defaultOverview?: boolean;
  /** Whether the grid of all pictures shows. */
  overview?: boolean;
  onOverviewChange?: (overview: boolean) => void;
  defaultPlaying?: boolean;
  playing?: boolean;
  onPlayingChange?: (playing: boolean) => void;
  /** How long a picture shows as it goes on by itself, in milliseconds. @default 5000 */
  interval?: number;
  defaultChrome?: boolean;
  /** Whether what lies over the pictures shows. */
  chrome?: boolean;
  onChromeChange?: (chrome: boolean) => void;
  /** Has that go by itself so many milliseconds after the last move, and while a picture is larger. */
  chromeDelay?: number;
  /** The pictures that stand alone in a spread, by their IDs. */
  apart?: readonly string[];
  /** Where the reader begins: over `defaultAt`. */
  defaultPlace?: ViewerPlace;
  onPlaceChange?: (place: ViewerPlaceNow) => void;
  /** Whether a press near a side turns. */
  tapSides?: boolean;
  /** A single press, at a share of the width and the height. Answering `true` takes it over. */
  onTap?: (x: number, y: number) => boolean | undefined;
  /** Has a press answered at once, and a second one right after it be a press of its own. */
  quickTap?: boolean;
  /** The picture became larger than its place, or fits it again. */
  onLargeChange?: (large: boolean) => void;
  /** It was pulled away or closed, and is back where it came from. */
  onClose?: () => void;
  /** A turn past the last picture (1), or before the first (-1). */
  onPastEnd?: (way: 1 | -1) => void;
  /** The element a picture was opened from. */
  origin?: (item: MediaViewerItem, index: number) => unknown;
  label?: string;
}

/**
 * Core's media viewer, bound to the calling component: it renders again as another picture is
 * turned to, and never for a move of a finger. The component calls `observe` with its element once
 * that is on the page, and `rendered` when `getRevision()` has changed, both in a layout effect.
 */
export function useMediaViewer(options: UseMediaViewerOptions): MediaViewerController {
  const latest = useLatest(options);
  useOwnerHeldDiagnostics("MediaViewer", options, [
    ["at", "onAtChange"],
    ["playing", "onPlayingChange"],
    ["scale", "onScaleChange"],
    ["overview", "onOverviewChange"],
  ]);
  const text = useLocalizedOptions("mediaViewer");
  const [controller] = useCoreController(() =>
    createMediaViewerController({
      ...text,
      items: () => latest.current.items,
      defaultAt: options.defaultAt,
      at: () => latest.current.at,
      onAtChange: (at) => latest.current.onAtChange?.(at),
      layout: () => latest.current.layout,
      rtl: () => latest.current.rtl,
      coverAlone: () => latest.current.coverAlone,
      preload: () => latest.current.preload,
      panes: () => latest.current.panes,
      defaultScale: options.defaultScale,
      scale: () => latest.current.scale,
      onScaleChange: (scale) => latest.current.onScaleChange?.(scale),
      stripStep: () => latest.current.stripStep,
      stripSpeed: () => latest.current.stripSpeed,
      paused: () => latest.current.paused,
      defaultOverview: options.defaultOverview,
      overview: () => latest.current.overview,
      onOverviewChange: (overview) => latest.current.onOverviewChange?.(overview),
      defaultPlaying: options.defaultPlaying,
      playing: () => latest.current.playing,
      onPlayingChange: (playing) => latest.current.onPlayingChange?.(playing),
      interval: () => latest.current.interval,
      tapSides: () => latest.current.tapSides,
      quickTap: () => latest.current.quickTap,
      onLargeChange: (large) => latest.current.onLargeChange?.(large),
      defaultChrome: options.defaultChrome,
      chrome: () => latest.current.chrome,
      onChromeChange: (chrome) => latest.current.onChromeChange?.(chrome),
      chromeDelay: () => latest.current.chromeDelay,
      apart: () => latest.current.apart,
      defaultPlace: options.defaultPlace,
      onPlaceChange: (place) => latest.current.onPlaceChange?.(place),
      // Read as they are now: whether there is one decides what a gesture does.
      get onTap() {
        return latest.current.onTap;
      },
      get onClose() {
        return latest.current.onClose;
      },
      get onPastEnd() {
        return latest.current.onPastEnd;
      },
      get origin() {
        return latest.current.origin;
      },
      label: () => latest.current.label,
    }),
  );
  return controller;
}
