import {
  createPagedTextController,
  type PagedTextController,
  type PagedTextLayout,
  type TextChapter,
  type TextMark,
  type TextPlace,
  type TextPlaceReason,
  type TextPress,
  type TextProgress,
  type TextSpan,
} from "@weiui/core";
import { useLocalizedOptions } from "../../../provider/config";
import { useCoreController, useLatest } from "../../hooks/use-core-controller";

export interface UsePagedTextOptions {
  /** All chapters, in their order. */
  chapters: readonly TextChapter[];
  /** Where the reader begins. */
  defaultPlace?: TextPlace;
  onPlaceChange?: (place: TextPlace, reason: TextPlaceReason) => void;
  onProgress?: (progress: TextProgress) => void;
  /** Called for a chapter that is near and has no `blocks` yet. */
  onNeed?: (chapter: string) => void;
  /** A turn past the last page (1), or before the first (-1). */
  onPastEnd?: (way: 1 | -1) => void;
  /** @default "page" */
  layout?: PagedTextLayout;
  /** The size of its letters, in pixels. */
  fontSize?: number;
  /** @default 1.75 */
  lineHeight?: number;
  fontFamily?: string;
  /** The most a line is long, in letters as wide as they are tall. @default 38 */
  measure?: number;
  /** The least room beside a page, in pixels. */
  margin?: number;
  /** Whether a paragraph begins two letters in. @default "auto" */
  indent?: "auto" | "in" | "none";
  /** What a press at a side does. @default "sides" */
  tapZones?: "sides" | "forward" | "off";
  /** In a scroll: how far down the view the line is that is read, 0 to 1. @default 0 */
  line?: number;
  /** A press on the words, with their place. Answering `true` takes it over. */
  onPress?: (place: Required<TextPlace>, press: TextPress) => boolean | undefined;
  onMiddle?: (press: TextPress) => void;
  marks?: readonly TextMark[];
  onMarkPress?: (id: string) => void;
  hits?: readonly TextSpan[];
  /** Which of `hits` the reader is at. */
  hit?: number;
  /** Has the text go on by itself, at so many signs a minute. */
  pace?: number;
  /** The same in pixels a second. */
  speed?: number;
  /** Has it wait for as long. */
  paused?: boolean;
  /** What is read aloud now. */
  spoken?: TextSpan;
  label?: string;
}

/**
 * Core's paged text, bound to the calling component: it renders again for another chapter or a
 * selection, and never for a turn. The component calls `observe` with its element once that is on
 * the page, `rendered` when `getRevision()` has changed and `paint` when `getPainted()` has.
 */
export function usePagedText(options: UsePagedTextOptions): PagedTextController {
  const latest = useLatest(options);
  const text = useLocalizedOptions("pagedText");
  const [controller] = useCoreController(() =>
    createPagedTextController({
      ...text,
      chapters: () => latest.current.chapters,
      defaultPlace: options.defaultPlace,
      onPlaceChange: (place, reason) => latest.current.onPlaceChange?.(place, reason),
      onProgress: (progress) => latest.current.onProgress?.(progress),
      onNeed: (chapter) => latest.current.onNeed?.(chapter),
      onPastEnd: (way) => latest.current.onPastEnd?.(way),
      layout: () => latest.current.layout,
      fontSize: () => latest.current.fontSize,
      lineHeight: () => latest.current.lineHeight,
      fontFamily: () => latest.current.fontFamily,
      measure: () => latest.current.measure,
      margin: () => latest.current.margin,
      indent: () => latest.current.indent,
      tapZones: () => latest.current.tapZones,
      line: () => latest.current.line,
      get onPress() {
        return latest.current.onPress;
      },
      onMiddle: (press) => latest.current.onMiddle?.(press),
      marks: () => latest.current.marks,
      // Read as it is now: whether there is one decides whose a press on a mark is.
      get onMarkPress() {
        return latest.current.onMarkPress;
      },
      hits: () => latest.current.hits,
      hit: () => latest.current.hit,
      pace: () => latest.current.pace,
      speed: () => latest.current.speed,
      paused: () => latest.current.paused,
      spoken: () => latest.current.spoken,
      label: () => latest.current.label,
    }),
  );
  return controller;
}
