import {
  createMediaViewerController,
  type MediaViewerController,
  type MediaViewerItem,
  type MediaViewerLayout,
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
  defaultPlaying?: boolean;
  playing?: boolean;
  onPlayingChange?: (playing: boolean) => void;
  /** How long a picture shows as it goes on by itself, in milliseconds. @default 5000 */
  interval?: number;
  /** Whether a press near a side turns. */
  tapSides?: boolean;
  /** A single press, at a share of the width and the height. Answering `true` takes it over. */
  onTap?: (x: number, y: number) => boolean | undefined;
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
      defaultPlaying: options.defaultPlaying,
      playing: () => latest.current.playing,
      onPlayingChange: (playing) => latest.current.onPlayingChange?.(playing),
      interval: () => latest.current.interval,
      tapSides: () => latest.current.tapSides,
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
