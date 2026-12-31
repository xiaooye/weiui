// Generated from packages/core/src/blueprint/components/paged-text.ts by packages/react/scripts/generate.ts: change the blueprint, not this file.
// @generated 58f0d079a72df5e0
"use client";
import {
  type PagedTextController,
  type PagedTextLayout,
  pagedTextStrings as pagedTextDefaults,
  type TextChapter,
  type TextMark,
  type TextPlace,
  type TextPlaceReason,
  type TextPress,
  type TextProgress,
  type TextSpan,
} from "@weiui/core";
import {
  type ComponentPropsWithoutRef,
  createContext,
  Fragment,
  forwardRef,
  type ReactNode,
  useLayoutEffect,
  useMemo,
  useRef,
} from "react";
import { usePagedText } from "../../headless/components/PagedText/use-paged-text";
import { useFollowing, useFollowingBeforePaint } from "../../headless/hooks/use-page";
import { domProps } from "../../headless/utils/dom-props";
import { mergeRefs, refWith } from "../../headless/utils/merge-refs";
import { SlotContent } from "../../headless/utils/slot-content";
import { useGroupStrings } from "../../provider/config";
import { cn } from "../../utils/cn";

/** What PagedText gives its parts: a new object each render, so that each reads the controller afresh. */
const PagedTextContext = /* @__PURE__ */ createContext<{
  readonly controller: PagedTextController;
} | null>(null);

/**
 * A long text to read, a chapter at a time, as pages, as two side by side or as one scroll. The
 * place of the reader is kept through every change of its letters or its size.
 */
export interface PagedTextProps
  extends Omit<
    ComponentPropsWithoutRef<"div">,
    | "chapters"
    | "children"
    | "defaultPlace"
    | "fontFamily"
    | "fontSize"
    | "hit"
    | "hits"
    | "indent"
    | "label"
    | "layout"
    | "line"
    | "lineHeight"
    | "margin"
    | "marks"
    | "measure"
    | "onMarkPress"
    | "onMiddle"
    | "onNeed"
    | "onPastEnd"
    | "onPlaceChange"
    | "onPress"
    | "onProgress"
    | "pace"
    | "paused"
    | "picture"
    | "selection"
    | "speed"
    | "spoken"
    | "tapZones"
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
   * Has the text go on by itself, at so many signs a minute: a scroll moves evenly, pages turn. It
   * waits while the reader touches it, selects words or has a menu open, and stops at the end.
   */
  pace?: number;
  /** The same in pixels a second, whatever the letters. */
  speed?: number;
  /** Has it wait for as long: while the reader's own settings are open. */
  paused?: boolean;
  /** What is read aloud now: the pages follow it, but for a while after the reader turned. */
  spoken?: TextSpan;
  label?: string;
  /** The content of its `picture` slot, or a function of what it gives that content. */
  picture?:
    | ReactNode
    | ((scope: {
        block: NonNullable<
          NonNullable<
            NonNullable<
              ReturnType<PagedTextController["getChapters"]>
            > extends readonly (infer Each)[]
              ? Each
              : unknown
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
      }) => ReactNode);
  /** The content of its `selection` slot, or a function of what it gives that content. */
  selection?:
    | ReactNode
    | ((scope: {
        selection: NonNullable<
          ReturnType<PagedTextController["getSelection"]>
        > extends readonly (infer Each)[]
          ? Each
          : unknown;
      }) => ReactNode);
  /**
   * The words of one block, for its `block`, where they are more than its `text`: a link, a note.
   * Its letters stay those of `text`, by which places and marks are counted.
   */
  children?:
    | ReactNode
    | ((scope: {
        block: NonNullable<
          NonNullable<
            NonNullable<
              ReturnType<PagedTextController["getChapters"]>
            > extends readonly (infer Each)[]
              ? Each
              : unknown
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
      }) => ReactNode);
}

/** Its element, with what its owner may call on it. */
export type PagedTextHandle = HTMLDivElement &
  Pick<
    PagedTextController,
    "turn" | "goTo" | "goToShare" | "getPlace" | "getProgress" | "clearSelection"
  >;

/**
 * A long text to read, a chapter at a time, as pages, as two side by side or as one scroll. The
 * place of the reader is kept through every change of its letters or its size.
 */
export const PagedText = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<PagedTextHandle, PagedTextProps>(function PagedText(
    {
      chapters,
      defaultPlace,
      onPlaceChange,
      onProgress,
      onNeed,
      onPastEnd,
      layout = "page",
      fontSize,
      lineHeight = 1.75,
      fontFamily,
      measure = 38,
      margin,
      indent = "auto",
      tapZones = "sides",
      line = 0,
      onPress,
      onMiddle,
      marks,
      onMarkPress,
      hits,
      hit,
      pace,
      speed,
      paused = false,
      spoken,
      label,
      picture,
      selection,
      children,
      className,
      ...rest
    },
    ref,
  ) {
    const pagedTextStrings = useGroupStrings("pagedText", pagedTextDefaults);
    const elementRef = useRef<HTMLDivElement>(null);
    const controller = usePagedText({
      chapters,
      defaultPlace,
      onPlaceChange,
      onProgress,
      onNeed,
      onPastEnd,
      layout,
      fontSize,
      lineHeight,
      fontFamily,
      measure,
      margin,
      indent,
      tapZones,
      line,
      onPress,
      onMiddle,
      marks,
      onMarkPress,
      hits,
      hit,
      pace,
      speed,
      paused,
      spoken,
      label,
    });
    useLayoutEffect(() => {
      const release: unknown = controller.observe(elementRef.current);
      return typeof release === "function" ? (release as () => void) : undefined;
    }, [controller]);
    const effect1 = controller.getRevision();
    useFollowingBeforePaint(effect1, () => controller.rendered());
    const effect2 = controller.getPacing();
    useFollowing(effect2, () => controller.setPacing());
    const effect3 = controller.getPainted();
    useFollowingBeforePaint(effect3, () => controller.paint());
    const handleRef = useMemo(
      () =>
        refWith<
          HTMLDivElement,
          Pick<
            PagedTextController,
            "turn" | "goTo" | "goToShare" | "getPlace" | "getProgress" | "clearSelection"
          >
        >(ref, {
          turn: controller.turn,
          goTo: controller.goTo,
          goToShare: controller.goToShare,
          getPlace: controller.getPlace,
          getProgress: controller.getProgress,
          clearSelection: controller.clearSelection,
        }),
      [ref, controller],
    );
    const setRef = useMemo(() => mergeRefs<HTMLDivElement>(handleRef, elementRef), [handleRef]);
    return (
      <PagedTextContext.Provider value={{ controller }}>
        <div
          ref={setRef}
          {...domProps<ComponentPropsWithoutRef<"div">>(controller.getRootProps(), rest)}
          className={cn("wui-paged-text", "wui-fills", className)}
        >
          <div
            {...domProps<ComponentPropsWithoutRef<"div">>(controller.getStageProps())}
            className="wui-paged-text__stage"
          >
            <span
              aria-hidden="true"
              data-wui-component="paged-text"
              data-part="probe"
              className="wui-paged-text__probe"
            >
              {"国Ag"}
            </span>
            <div
              {...domProps<ComponentPropsWithoutRef<"div">>(controller.getTrackProps())}
              className="wui-paged-text__track"
            >
              {controller.getChapters().map((chapter) => (
                <Fragment key={chapter.id}>
                  <section
                    {...domProps<ComponentPropsWithoutRef<"section">>(
                      controller.getChapterProps(chapter),
                    )}
                    className="wui-paged-text__chapter"
                  >
                    <div
                      {...domProps<ComponentPropsWithoutRef<"div">>(controller.getLayerProps())}
                      className="wui-paged-text__layer"
                    />
                    <div
                      {...domProps<ComponentPropsWithoutRef<"div">>(
                        controller.getContentProps(chapter),
                      )}
                      className="wui-paged-text__content"
                    >
                      {controller.isTitled(chapter) ? (
                        <h2 className="wui-paged-text__title">{chapter.title}</h2>
                      ) : null}
                      {chapter.blocks != null ? (
                        chapter.blocks.map((block) => (
                          <Fragment key={block.id}>
                            {block.kind === "heading" ? (
                              <h3
                                {...domProps<ComponentPropsWithoutRef<"h3">>(
                                  controller.getBlockProps(block),
                                )}
                                className="wui-paged-text__block"
                              >
                                {children != null ? (
                                  <SlotContent render={children} scope={{ block: block }} />
                                ) : (
                                  block.text
                                )}
                              </h3>
                            ) : block.kind === "title" ? (
                              <h2
                                {...domProps<ComponentPropsWithoutRef<"h2">>(
                                  controller.getBlockProps(block),
                                )}
                                className={cn("wui-paged-text__block", "wui-paged-text__title")}
                              >
                                {children != null ? (
                                  <SlotContent render={children} scope={{ block: block }} />
                                ) : (
                                  block.text
                                )}
                              </h2>
                            ) : block.kind === "quote" ? (
                              <blockquote
                                {...domProps<ComponentPropsWithoutRef<"blockquote">>(
                                  controller.getBlockProps(block),
                                )}
                                className="wui-paged-text__block"
                              >
                                {children != null ? (
                                  <SlotContent render={children} scope={{ block: block }} />
                                ) : (
                                  block.text
                                )}
                              </blockquote>
                            ) : block.kind === "line" ? (
                              <hr
                                {...domProps<ComponentPropsWithoutRef<"hr">>(
                                  controller.getBlockProps(block),
                                )}
                                className="wui-paged-text__block"
                              />
                            ) : block.kind === "picture" ? (
                              <figure
                                {...domProps<ComponentPropsWithoutRef<"figure">>(
                                  controller.getBlockProps(block),
                                )}
                                className="wui-paged-text__block"
                              >
                                {picture != null ? (
                                  typeof picture === "function" ? (
                                    picture({ block: block })
                                  ) : (
                                    picture
                                  )
                                ) : (
                                  <img
                                    alt=""
                                    {...domProps<ComponentPropsWithoutRef<"img">>(
                                      controller.getPictureProps(block),
                                    )}
                                    className="wui-paged-text__picture"
                                  />
                                )}
                                {block.text != null ? (
                                  <figcaption className="wui-paged-text__caption">
                                    {block.text}
                                  </figcaption>
                                ) : null}
                              </figure>
                            ) : (
                              <p
                                {...domProps<ComponentPropsWithoutRef<"p">>(
                                  controller.getBlockProps(block),
                                )}
                                className="wui-paged-text__block"
                              >
                                {children != null ? (
                                  <SlotContent render={children} scope={{ block: block }} />
                                ) : (
                                  block.text
                                )}
                              </p>
                            )}
                          </Fragment>
                        ))
                      ) : chapter.failed ? (
                        <button
                          {...domProps<ComponentPropsWithoutRef<"button">>(
                            controller.getRetryProps(chapter),
                          )}
                          className="wui-paged-text__retry"
                        >
                          {pagedTextStrings.retry}
                        </button>
                      ) : (
                        <p role="status" className="wui-paged-text__loading">
                          {controller.getLoadingText()}
                        </p>
                      )}
                    </div>
                  </section>
                </Fragment>
              ))}
            </div>
          </div>
          {selection != null
            ? controller.getSelection().map((selected, selectedIndex) => (
                <Fragment key={selectedIndex}>
                  <div
                    {...domProps<ComponentPropsWithoutRef<"div">>(
                      controller.getSelectionProps(selected),
                    )}
                    className="wui-paged-text__selection"
                  >
                    {typeof selection === "function"
                      ? selection({ selection: selected })
                      : selection}
                  </div>
                </Fragment>
              ))
            : null}
        </div>
      </PagedTextContext.Provider>
    );
  }),
  { displayName: "PagedText" },
);
