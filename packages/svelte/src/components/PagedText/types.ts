// Generated from packages/core/src/blueprint/components/paged-text.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated c892277ac911f3a9
import type {
  PagedTextLayout,
  TextChapter,
  TextMark,
  TextPlace,
  TextPlaceReason,
  TextPress,
  TextProgress,
  TextSelection,
  TextSpan,
} from "@weiui/core";
import type { Snippet } from "svelte";
import type { SvelteHTMLElements } from "svelte/elements";

/**
 * A long text to read, a chapter at a time, as pages, as two side by side or as one scroll. The
 * place of the reader is kept through every change of its letters or its size.
 */
export interface PagedTextProps
  extends Omit<
    SvelteHTMLElements["div"],
    | "children"
    | "chapters"
    | "defaultPlace"
    | "onPlaceChange"
    | "onProgress"
    | "onNeed"
    | "onPastEnd"
    | "layout"
    | "fontSize"
    | "lineHeight"
    | "fontFamily"
    | "measure"
    | "margin"
    | "indent"
    | "tapZones"
    | "line"
    | "onPress"
    | "onMiddle"
    | "marks"
    | "onMarkPress"
    | "hits"
    | "hit"
    | "pace"
    | "speed"
    | "paused"
    | "spoken"
    | "label"
    | "picture"
    | "selection"
  > {
  /** All chapters, in their order. */
  chapters: readonly TextChapter[];
  /** Where the reader begins. */
  defaultPlace?: TextPlace;
  /** Called with the place as the reader comes to rest at another. */
  onPlaceChange?: (place: TextPlace, reason: TextPlaceReason) => void;
  /** Called along with it: how far that is. */
  onProgress?: (progress: TextProgress) => void;
  /** Called for a chapter that is near and has no `blocks` yet, once until it has. */
  onNeed?: (chapter: string) => void;
  /** A turn past the last page (1), or before the first (-1). */
  onPastEnd?: (way: 1 | -1) => void;
  layout?: PagedTextLayout;
  /** The size of its letters, in pixels. */
  fontSize?: number;
  lineHeight?: number;
  fontFamily?: string;
  /** The most a line is long, in the width of a letter as wide as it is tall. */
  measure?: number;
  /** The least room beside a page, in pixels. */
  margin?: number;
  /** Whether a paragraph begins two letters in. `auto`: where it is Chinese. */
  indent?: "auto" | "in" | "none";
  /** What a press at a side does: turn that way, or forward at both. */
  tapZones?: "sides" | "forward" | "off";
  /** In a scroll: how far down the view the line is that is read, 0 to 1. */
  line?: number;
  /** A press on the words, with their place. Answering `true` takes it over: nothing is turned. */
  onPress?: (place: Required<TextPlace>, press: TextPress) => boolean;
  /** A press in the middle, or anywhere in a scroll. */
  onMiddle?: (press: TextPress) => void;
  marks?: readonly TextMark[];
  /** A press on what is marked, with the mark's ID. */
  onMarkPress?: (id: string) => void;
  /** What a search found, and which of it the reader is at. */
  hits?: readonly TextSpan[];
  hit?: number;
  /**
   * Has the text go on by itself, at so many signs a minute: a scroll moves evenly, pages turn.
   * It waits while the reader touches it, selects words or has a menu open, and stops at the end.
   */
  pace?: number;
  /** The same in pixels a second, whatever the letters. */
  speed?: number;
  /** Has it wait for as long: while the reader's own settings are open. */
  paused?: boolean;
  /** What is read aloud now: the pages follow it, but for a while after the reader turned. */
  spoken?: TextSpan;
  label?: string;
  /** The content. */
  children?: Snippet<
    [
      {
        block: NonNullable<
          NonNullable<
            NonNullable<readonly TextChapter[]> extends readonly (infer Each)[] ? Each : unknown
          > extends infer Each
            ? Each extends unknown
              ? "blocks" extends keyof Each
                ? Each["blocks"]
                : undefined
              : never
            : never
        > extends readonly (infer Each)[]
          ? Each
          : unknown;
      },
    ]
  >;
  /** The content of its picture slot. */
  picture?: Snippet<
    [
      {
        block: NonNullable<
          NonNullable<
            NonNullable<readonly TextChapter[]> extends readonly (infer Each)[] ? Each : unknown
          > extends infer Each
            ? Each extends unknown
              ? "blocks" extends keyof Each
                ? Each["blocks"]
                : undefined
              : never
            : never
        > extends readonly (infer Each)[]
          ? Each
          : unknown;
      },
    ]
  >;
  /** The content of its selection slot. */
  selection?: Snippet<
    [
      {
        selection: NonNullable<readonly TextSelection[]> extends readonly (infer Each)[]
          ? Each
          : unknown;
      },
    ]
  >;
}
