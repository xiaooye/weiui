// Generated from packages/core/src/blueprint/components/media-viewer.ts by packages/react/scripts/generate.ts: change the blueprint, not this file.
// @generated 71ed7e5699d48ed5
"use client";
import {
  cssLength,
  type MediaViewerController,
  type MediaViewerItem,
  type MediaViewerLayout,
  type MediaViewerPanes,
  type ViewerPlace,
  type ViewerPlaceNow,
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
import { useMediaViewer } from "../../headless/components/MediaViewer/use-media-viewer";
import { useFollowing, useFollowingBeforePaint } from "../../headless/hooks/use-page";
import { domProps } from "../../headless/utils/dom-props";
import { mergeRefs, refWith } from "../../headless/utils/merge-refs";
import { SlotContent } from "../../headless/utils/slot-content";
import { cn } from "../../utils/cn";

/** What MediaViewer gives its parts: a new object each render, so that each reads the controller afresh. */
const MediaViewerContext = /* @__PURE__ */ createContext<{
  readonly controller: MediaViewerController;
} | null>(null);

/**
 * Pictures as large as the window: fingers, wheel and keys make one larger, move it, turn to the
 * next and pull it away. It stands in a Dialog of `size="screen"`.
 */
export interface MediaViewerProps
  extends Omit<
    ComponentPropsWithoutRef<"div">,
    | "actions"
    | "ambient"
    | "apart"
    | "at"
    | "bottom"
    | "caption"
    | "cell"
    | "children"
    | "chrome"
    | "chromeDelay"
    | "count"
    | "coverAlone"
    | "defaultAt"
    | "defaultChrome"
    | "defaultOverview"
    | "defaultPlace"
    | "defaultPlaying"
    | "defaultScale"
    | "framed"
    | "ground"
    | "interval"
    | "items"
    | "label"
    | "layout"
    | "onAtChange"
    | "onChromeChange"
    | "onClose"
    | "onLargeChange"
    | "onOverviewChange"
    | "onPastEnd"
    | "onPlaceChange"
    | "onPlayingChange"
    | "onScaleChange"
    | "onTap"
    | "origin"
    | "overlay"
    | "overview"
    | "pages"
    | "panes"
    | "paused"
    | "playing"
    | "preload"
    | "quickTap"
    | "rail"
    | "rtl"
    | "scale"
    | "scrubber"
    | "slideshow"
    | "stripEnd"
    | "stripGap"
    | "stripSpeed"
    | "stripStart"
    | "stripStep"
    | "tapSides"
    | "thumb"
    | "top"
  > {
  items: readonly MediaViewerItem[];
  /**
   * The owner's at, while it holds one: shown as given, and changes are only reported. With
   * `onAtChange`, the owner holds it.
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
   * The owner's scale, while it holds one: shown as given, and changes are only reported. With
   * `onScaleChange`, the owner holds it.
   */
  scale?: number;
  /** How wide a strip is against its column, 0.5 to 4. */
  defaultScale?: number;
  /**
   * How far a press at a side scrolls a strip, as a share of the view: 0.5 for half a screen. Where
   * it is given, Page Up, Page Down and Space go as far.
   */
  stripStep?: number;
  /**
   * Has a strip go on by itself, at so many pixels a second. It waits while the reader touches it,
   * has a menu or the grid open, and stops at the end.
   */
  stripSpeed?: number;
  /** Has the strip and the slideshow wait for as long. */
  paused?: boolean;
  /**
   * The owner's overview, while it holds one: shown as given, and changes are only reported. With
   * `onOverviewChange`, the owner holds it.
   */
  overview?: boolean;
  /** Whether the grid of all pictures shows. */
  defaultOverview?: boolean;
  /** How many pictures or spreads on either side are loaded ahead; 0 for none. */
  preload?: number;
  /**
   * The owner's playing, while it holds one: shown as given, and changes are only reported. With
   * `onPlayingChange`, the owner holds it.
   */
  playing?: boolean;
  /** Whether it goes on by itself. */
  defaultPlaying?: boolean;
  /** How long a picture shows then, in milliseconds. */
  interval?: number;
  /**
   * The owner's chrome, while it holds one: shown as given, and changes are only reported. With
   * `onChromeChange`, the owner holds it.
   */
  chrome?: boolean;
  /** Whether what lies over the pictures shows. */
  defaultChrome?: boolean;
  /**
   * Has that go by itself: so many milliseconds after the last move or key, and while a picture is
   * larger. It comes back with the mouse, a key or a press.
   */
  chromeDelay?: number;
  /** The pictures that stand alone in a spread, by their IDs: those after them pair anew. */
  apart?: readonly string[];
  /** Where the reader begins: over `defaultAt`. */
  defaultPlace?: ViewerPlace;
  /** Called with the place as the reader comes to rest at another. */
  onPlaceChange?: (place: ViewerPlaceNow) => void;
  /** Whether a press near a side turns, and only one in the middle shows or hides the bars. */
  tapSides?: boolean;
  /**
   * A single press on the pictures, at a share of the width and the height. Answering `true` takes
   * it over.
   */
  onTap?: (x: number, y: number) => boolean;
  /**
   * Has a press answered at once: a second one right after it is a press of its own, and makes
   * nothing larger. For who goes on by pressing.
   */
  quickTap?: boolean;
  /** The picture became larger than its place, or fits it again. */
  onLargeChange?: (large: boolean) => void;
  /** A turn past the last picture (1), or before the first (-1): another chapter. */
  onPastEnd?: (way: 1 | -1) => void;
  /** The element a picture was opened from, which it comes out of and goes back into. */
  origin?: (item: MediaViewerItem, index: number) => unknown;
  /** What it is, for a screen reader. */
  label?: string;
  /**
   * Has a soft blur of the picture itself (its `thumbnail`) behind it, in place of the dark. The
   * `ground` slot can stand in for what is blurred.
   */
  ambient?: boolean;
  /**
   * On a large screen the picture stands between what lies over it, with room for that; one made
   * larger still has all of it.
   */
  framed?: boolean;
  /** The room between the pictures of a strip; a number is pixels. */
  stripGap?: string | number;
  /**
   * The room over the first picture of a strip, for the bar above; a number is pixels. Default:
   * none, and with `framed` as tall as that bar.
   */
  stripStart?: string | number;
  /**
   * The room under the last picture of a strip, for the bar below; a number is pixels. Default: 80,
   * and with `framed` as tall as that bar.
   */
  stripEnd?: string | number;
  /**
   * Shows a rail of small pictures, the one that is looked at in its middle: a finger or the wheel
   * goes along all of them.
   */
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
  /** Called with the chrome an interaction asks for. */
  onChromeChange?: (chrome: boolean) => void;
  /** It was pulled away, closed by its button or by Escape, and is back where it came from. */
  onClose?: () => void;
  /** The content of its `ground` slot, or a function of what it gives that content. */
  ground?:
    | ReactNode
    | ((scope: {
        item: NonNullable<
          NonNullable<
            ReturnType<MediaViewerController["getGrounds"]>
          > extends readonly (infer Each)[]
            ? Each
            : unknown
        > extends infer Each
          ? Each extends unknown
            ? "item" extends keyof Each
              ? Each["item"]
              : undefined
            : never
          : never;
        index: NonNullable<
          NonNullable<
            ReturnType<MediaViewerController["getGrounds"]>
          > extends readonly (infer Each)[]
            ? Each
            : unknown
        > extends infer Each
          ? Each extends unknown
            ? "index" extends keyof Each
              ? Each["index"]
              : undefined
            : never
          : never;
      }) => ReactNode);
  /** The content of its `overlay` slot, or a function of what it gives that content. */
  overlay?:
    | ReactNode
    | ((scope: {
        item: NonNullable<
          NonNullable<ReturnType<MediaViewerController["getPages"]>> extends readonly (infer Each)[]
            ? Each
            : unknown
        > extends infer Each
          ? Each extends unknown
            ? "item" extends keyof Each
              ? Each["item"]
              : undefined
            : never
          : never;
        index: NonNullable<
          NonNullable<ReturnType<MediaViewerController["getPages"]>> extends readonly (infer Each)[]
            ? Each
            : unknown
        > extends infer Each
          ? Each extends unknown
            ? "index" extends keyof Each
              ? Each["index"]
              : undefined
            : never
          : never;
      }) => ReactNode);
  /** The content of its `top` slot, or a function of what it gives that content. */
  top?:
    | ReactNode
    | ((scope: {
        item: NonNullable<
          NonNullable<
            ReturnType<MediaViewerController["getCurrent"]>
          > extends readonly (infer Each)[]
            ? Each
            : unknown
        > extends infer Each
          ? Each extends unknown
            ? "item" extends keyof Each
              ? Each["item"]
              : undefined
            : never
          : never;
        index: NonNullable<
          NonNullable<
            ReturnType<MediaViewerController["getCurrent"]>
          > extends readonly (infer Each)[]
            ? Each
            : unknown
        > extends infer Each
          ? Each extends unknown
            ? "index" extends keyof Each
              ? Each["index"]
              : undefined
            : never
          : never;
        pane: ReturnType<MediaViewerController["getPane"]>;
        panes: ReturnType<MediaViewerController["getPanes"]>;
      }) => ReactNode);
  /** The content of its `count` slot, or a function of what it gives that content. */
  count?:
    | ReactNode
    | ((scope: {
        item: NonNullable<
          NonNullable<
            ReturnType<MediaViewerController["getCurrent"]>
          > extends readonly (infer Each)[]
            ? Each
            : unknown
        > extends infer Each
          ? Each extends unknown
            ? "item" extends keyof Each
              ? Each["item"]
              : undefined
            : never
          : never;
        index: NonNullable<
          NonNullable<
            ReturnType<MediaViewerController["getCurrent"]>
          > extends readonly (infer Each)[]
            ? Each
            : unknown
        > extends infer Each
          ? Each extends unknown
            ? "index" extends keyof Each
              ? Each["index"]
              : undefined
            : never
          : never;
        pane: ReturnType<MediaViewerController["getPane"]>;
        panes: ReturnType<MediaViewerController["getPanes"]>;
      }) => ReactNode);
  /** The content of its `actions` slot, or a function of what it gives that content. */
  actions?:
    | ReactNode
    | ((scope: {
        item: NonNullable<
          NonNullable<
            ReturnType<MediaViewerController["getCurrent"]>
          > extends readonly (infer Each)[]
            ? Each
            : unknown
        > extends infer Each
          ? Each extends unknown
            ? "item" extends keyof Each
              ? Each["item"]
              : undefined
            : never
          : never;
        index: NonNullable<
          NonNullable<
            ReturnType<MediaViewerController["getCurrent"]>
          > extends readonly (infer Each)[]
            ? Each
            : unknown
        > extends infer Each
          ? Each extends unknown
            ? "index" extends keyof Each
              ? Each["index"]
              : undefined
            : never
          : never;
      }) => ReactNode);
  /** The content of its `bottom` slot, or a function of what it gives that content. */
  bottom?:
    | ReactNode
    | ((scope: {
        item: NonNullable<
          NonNullable<
            ReturnType<MediaViewerController["getCurrent"]>
          > extends readonly (infer Each)[]
            ? Each
            : unknown
        > extends infer Each
          ? Each extends unknown
            ? "item" extends keyof Each
              ? Each["item"]
              : undefined
            : never
          : never;
        index: NonNullable<
          NonNullable<
            ReturnType<MediaViewerController["getCurrent"]>
          > extends readonly (infer Each)[]
            ? Each
            : unknown
        > extends infer Each
          ? Each extends unknown
            ? "index" extends keyof Each
              ? Each["index"]
              : undefined
            : never
          : never;
        pane: ReturnType<MediaViewerController["getPane"]>;
        panes: ReturnType<MediaViewerController["getPanes"]>;
      }) => ReactNode);
  /** The content of its `caption` slot, or a function of what it gives that content. */
  caption?:
    | ReactNode
    | ((scope: {
        item: NonNullable<
          NonNullable<
            ReturnType<MediaViewerController["getCurrent"]>
          > extends readonly (infer Each)[]
            ? Each
            : unknown
        > extends infer Each
          ? Each extends unknown
            ? "item" extends keyof Each
              ? Each["item"]
              : undefined
            : never
          : never;
        index: NonNullable<
          NonNullable<
            ReturnType<MediaViewerController["getCurrent"]>
          > extends readonly (infer Each)[]
            ? Each
            : unknown
        > extends infer Each
          ? Each extends unknown
            ? "index" extends keyof Each
              ? Each["index"]
              : undefined
            : never
          : never;
      }) => ReactNode);
  /** The content of its `thumb` slot, or a function of what it gives that content. */
  thumb?:
    | ReactNode
    | ((scope: {
        item: NonNullable<
          NonNullable<
            ReturnType<MediaViewerController["getThumbs"]>
          > extends readonly (infer Each)[]
            ? Each
            : unknown
        > extends infer Each
          ? Each extends unknown
            ? "item" extends keyof Each
              ? Each["item"]
              : undefined
            : never
          : never;
        index: NonNullable<
          NonNullable<
            ReturnType<MediaViewerController["getThumbs"]>
          > extends readonly (infer Each)[]
            ? Each
            : unknown
        > extends infer Each
          ? Each extends unknown
            ? "index" extends keyof Each
              ? Each["index"]
              : undefined
            : never
          : never;
      }) => ReactNode);
  /** The content of its `cell` slot, or a function of what it gives that content. */
  cell?:
    | ReactNode
    | ((scope: {
        item: NonNullable<
          NonNullable<ReturnType<MediaViewerController["getCells"]>> extends readonly (infer Each)[]
            ? Each
            : unknown
        > extends infer Each
          ? Each extends unknown
            ? "item" extends keyof Each
              ? Each["item"]
              : undefined
            : never
          : never;
        index: NonNullable<
          NonNullable<ReturnType<MediaViewerController["getCells"]>> extends readonly (infer Each)[]
            ? Each
            : unknown
        > extends infer Each
          ? Each extends unknown
            ? "index" extends keyof Each
              ? Each["index"]
              : undefined
            : never
          : never;
      }) => ReactNode);
  /**
   * What stands in the place of one picture, for its `item` and `index`: a picture of your own, a
   * film. Without it, the item's `src`.
   */
  children?:
    | ReactNode
    | ((scope: {
        item: NonNullable<
          NonNullable<ReturnType<MediaViewerController["getPages"]>> extends readonly (infer Each)[]
            ? Each
            : unknown
        > extends infer Each
          ? Each extends unknown
            ? "item" extends keyof Each
              ? Each["item"]
              : undefined
            : never
          : never;
        index: NonNullable<
          NonNullable<ReturnType<MediaViewerController["getPages"]>> extends readonly (infer Each)[]
            ? Each
            : unknown
        > extends infer Each
          ? Each extends unknown
            ? "index" extends keyof Each
              ? Each["index"]
              : undefined
            : never
          : never;
      }) => ReactNode);
}

/** Its element, with what its owner may call on it. */
export type MediaViewerHandle = HTMLDivElement &
  Pick<
    MediaViewerController,
    "goTo" | "turn" | "zoomTo" | "close" | "getPlace" | "getScroller" | "setChrome"
  >;

/**
 * Pictures as large as the window: fingers, wheel and keys make one larger, move it, turn to the
 * next and pull it away. It stands in a Dialog of `size="screen"`.
 */
export const MediaViewer = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<MediaViewerHandle, MediaViewerProps>(function MediaViewer(
    {
      items,
      at,
      defaultAt = 0,
      layout = "single",
      rtl = false,
      coverAlone = false,
      panes,
      scale,
      defaultScale = 1,
      stripStep = 0.85,
      stripSpeed,
      paused = false,
      overview,
      defaultOverview = false,
      preload = 1,
      playing,
      defaultPlaying = false,
      interval = 5000,
      chrome,
      defaultChrome = true,
      chromeDelay,
      apart,
      defaultPlace,
      onPlaceChange,
      tapSides = false,
      onTap,
      quickTap = false,
      onLargeChange,
      onPastEnd,
      origin,
      label,
      ambient = false,
      framed = false,
      stripGap,
      stripStart,
      stripEnd,
      rail = false,
      scrubber = false,
      pages = false,
      slideshow = false,
      onAtChange,
      onScaleChange,
      onOverviewChange,
      onPlayingChange,
      onChromeChange,
      onClose,
      ground,
      overlay,
      top,
      count,
      actions,
      bottom,
      caption,
      thumb,
      cell,
      children,
      className,
      style,
      ...rest
    },
    ref,
  ) {
    const elementRef = useRef<HTMLDivElement>(null);
    const overviewRef = useRef<HTMLDivElement>(null);
    const controller = useMediaViewer({
      items,
      at,
      defaultAt,
      onAtChange,
      layout,
      rtl,
      coverAlone,
      panes,
      scale,
      defaultScale,
      onScaleChange,
      stripStep,
      stripSpeed,
      paused,
      overview,
      defaultOverview,
      onOverviewChange,
      preload,
      playing,
      defaultPlaying,
      onPlayingChange,
      interval,
      chrome,
      defaultChrome,
      onChromeChange,
      chromeDelay,
      apart,
      defaultPlace,
      onPlaceChange,
      tapSides,
      onTap,
      quickTap,
      onLargeChange,
      onClose: onClose !== undefined ? () => onClose?.() : undefined,
      onPastEnd,
      origin,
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
    const effect3 = controller.isOverview();
    useLayoutEffect(() => {
      if (!effect3) return undefined;
      const release: unknown = controller.observeOverview(overviewRef.current);
      return typeof release === "function" ? (release as () => void) : undefined;
    }, [controller, effect3]);
    const handleRef = useMemo(
      () =>
        refWith<
          HTMLDivElement,
          Pick<
            MediaViewerController,
            "goTo" | "turn" | "zoomTo" | "close" | "getPlace" | "getScroller" | "setChrome"
          >
        >(ref, {
          goTo: controller.goTo,
          turn: controller.turn,
          zoomTo: controller.zoomTo,
          close: controller.close,
          getPlace: controller.getPlace,
          getScroller: controller.getScroller,
          setChrome: controller.setChrome,
        }),
      [ref, controller],
    );
    const setRef = useMemo(() => mergeRefs<HTMLDivElement>(handleRef, elementRef), [handleRef]);
    const wuiMediaViewerRowGapStyle = cssLength(stripGap);
    const wuiMediaViewerStartStyle = cssLength(stripStart);
    const wuiMediaViewerEndStyle = cssLength(stripEnd);
    return (
      <MediaViewerContext.Provider value={{ controller }}>
        <div
          ref={setRef}
          {...domProps<ComponentPropsWithoutRef<"div">>(controller.getRootProps(), {
            ...rest,
            style: {
              ...style,
              ...(wuiMediaViewerRowGapStyle === undefined
                ? {}
                : { "--wui-media-viewer-row-gap": wuiMediaViewerRowGapStyle }),
              ...(wuiMediaViewerStartStyle === undefined
                ? {}
                : { "--wui-media-viewer-start": wuiMediaViewerStartStyle }),
              ...(wuiMediaViewerEndStyle === undefined
                ? {}
                : { "--wui-media-viewer-end": wuiMediaViewerEndStyle }),
            },
          })}
          className={cn(
            "wui-media-viewer",
            "wui-fills",
            "dark",
            framed && "wui-media-viewer--framed",
            className,
          )}
        >
          <div
            {...domProps<ComponentPropsWithoutRef<"div">>(controller.getBackdropProps())}
            className="wui-media-viewer__backdrop"
          >
            {ground != null || ambient
              ? controller.getGrounds().map((behind) => (
                  <Fragment key={behind.key}>
                    <div
                      {...domProps<ComponentPropsWithoutRef<"div">>(
                        controller.getGroundProps(behind),
                      )}
                      className="wui-media-viewer__ground"
                    >
                      {ground != null ? (
                        typeof ground === "function" ? (
                          ground({ item: behind.item, index: behind.index })
                        ) : (
                          ground
                        )
                      ) : (
                        <img
                          src={behind.item?.thumbnail ?? behind.item?.src}
                          alt=""
                          decoding="async"
                        />
                      )}
                    </div>
                  </Fragment>
                ))
              : null}
          </div>
          <div
            {...domProps<ComponentPropsWithoutRef<"div">>(controller.getStageProps())}
            className="wui-media-viewer__stage"
          >
            {controller.isStrip() ? (
              <div
                {...domProps<ComponentPropsWithoutRef<"div">>(controller.getColumnProps())}
                className="wui-media-viewer__column"
              >
                <div
                  {...domProps<ComponentPropsWithoutRef<"div">>(controller.getSpaceProps("before"))}
                  className="wui-media-viewer__space"
                />
                {controller.getPages().map((page) => (
                  <Fragment key={page.key}>
                    <div
                      {...domProps<ComponentPropsWithoutRef<"div">>(controller.getFrameProps(page))}
                      className="wui-media-viewer__frame"
                    >
                      {page.near ? (
                        <>
                          {children != null ? (
                            <SlotContent
                              render={children}
                              scope={{ item: page.item, index: page.index }}
                            />
                          ) : controller.isFailed(page) ? (
                            <button
                              {...domProps<ComponentPropsWithoutRef<"button">>(
                                controller.getRetryProps(page),
                              )}
                              className="wui-media-viewer__retry"
                            >
                              {"↻"}
                            </button>
                          ) : (
                            <img
                              alt=""
                              {...domProps<ComponentPropsWithoutRef<"img">>(
                                controller.getPictureProps(page),
                              )}
                              className="wui-media-viewer__picture"
                            />
                          )}
                          {overlay != null ? (
                            <div className="wui-media-viewer__overlay">
                              {typeof overlay === "function"
                                ? overlay({ item: page.item, index: page.index })
                                : overlay}
                            </div>
                          ) : null}
                        </>
                      ) : null}
                    </div>
                  </Fragment>
                ))}
                <div
                  {...domProps<ComponentPropsWithoutRef<"div">>(controller.getSpaceProps("after"))}
                  className="wui-media-viewer__space"
                />
              </div>
            ) : (
              <div
                {...domProps<ComponentPropsWithoutRef<"div">>(controller.getTrackProps())}
                className="wui-media-viewer__track"
              >
                {controller.getSheets().map((sheet) => (
                  <Fragment key={sheet.key}>
                    <div
                      {...domProps<ComponentPropsWithoutRef<"div">>(
                        controller.getSlideProps(sheet),
                      )}
                      className="wui-media-viewer__slide"
                    >
                      <div
                        {...domProps<ComponentPropsWithoutRef<"div">>(
                          controller.getZoomProps(sheet),
                        )}
                        className="wui-media-viewer__zoom"
                      >
                        {sheet.pages.map((page) => (
                          <Fragment key={page.key}>
                            <div
                              {...domProps<ComponentPropsWithoutRef<"div">>(
                                controller.getFrameProps(page),
                              )}
                              className="wui-media-viewer__frame"
                            >
                              {page.near ? (
                                <>
                                  {children != null ? (
                                    <SlotContent
                                      render={children}
                                      scope={{ item: page.item, index: page.index }}
                                    />
                                  ) : controller.isFailed(page) ? (
                                    <button
                                      {...domProps<ComponentPropsWithoutRef<"button">>(
                                        controller.getRetryProps(page),
                                      )}
                                      className="wui-media-viewer__retry"
                                    >
                                      {"↻"}
                                    </button>
                                  ) : (
                                    <img
                                      alt=""
                                      {...domProps<ComponentPropsWithoutRef<"img">>(
                                        controller.getPictureProps(page),
                                      )}
                                      className="wui-media-viewer__picture"
                                    />
                                  )}
                                  {overlay != null ? (
                                    <div className="wui-media-viewer__overlay">
                                      {typeof overlay === "function"
                                        ? overlay({ item: page.item, index: page.index })
                                        : overlay}
                                    </div>
                                  ) : null}
                                </>
                              ) : null}
                            </div>
                          </Fragment>
                        ))}
                      </div>
                    </div>
                  </Fragment>
                ))}
              </div>
            )}
          </div>
          <div className={cn("wui-media-viewer__bar", "wui-media-viewer__bar--top")}>
            {top != null ? (
              controller.getCurrent().map((current, currentIndex) => (
                <Fragment key={currentIndex}>
                  <div className="wui-media-viewer__own">
                    {typeof top === "function"
                      ? top({
                          item: current.item,
                          index: current.index,
                          pane: controller.getPane(),
                          panes: controller.getPanes(),
                        })
                      : top}
                  </div>
                </Fragment>
              ))
            ) : (
              <>
                <span aria-live="polite" className="wui-media-viewer__count">
                  {count != null
                    ? controller.getCurrent().map((current, currentIndex) => (
                        <Fragment key={currentIndex}>
                          <div className="wui-media-viewer__own">
                            {typeof count === "function"
                              ? count({
                                  item: current.item,
                                  index: current.index,
                                  pane: controller.getPane(),
                                  panes: controller.getPanes(),
                                })
                              : count}
                          </div>
                        </Fragment>
                      ))
                    : controller.hasCount()
                      ? controller.getCountText()
                      : null}
                </span>
                {actions != null
                  ? controller.getCurrent().map((current, currentIndex) => (
                      <Fragment key={currentIndex}>
                        <div className="wui-media-viewer__actions">
                          {typeof actions === "function"
                            ? actions({ item: current.item, index: current.index })
                            : actions}
                        </div>
                      </Fragment>
                    ))
                  : null}
                {pages ? (
                  <button
                    {...domProps<ComponentPropsWithoutRef<"button">>(controller.getPagesProps())}
                    className="wui-media-viewer__button"
                  >
                    {"▦"}
                  </button>
                ) : null}
                {slideshow ? (
                  <button
                    {...domProps<ComponentPropsWithoutRef<"button">>(controller.getPlayProps())}
                    className="wui-media-viewer__button"
                  >
                    {controller.isPlaying() ? "❚❚" : "▶"}
                  </button>
                ) : null}
                {onClose !== undefined ? (
                  <button
                    {...domProps<ComponentPropsWithoutRef<"button">>(controller.getCloseProps())}
                    className="wui-media-viewer__button"
                  >
                    {
                      <svg
                        viewBox="0 0 24 24"
                        width="14"
                        height="14"
                        aria-hidden="true"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M18 6 6 18" />
                        <path d="m6 6 12 12" />
                      </svg>
                    }
                  </button>
                ) : null}
              </>
            )}
          </div>
          {!controller.isStrip() ? (
            <>
              <button
                {...domProps<ComponentPropsWithoutRef<"button">>(controller.getPreviousProps())}
                className={cn("wui-media-viewer__button", "wui-media-viewer__turn")}
              >
                {
                  <svg
                    viewBox="0 0 24 24"
                    width="20"
                    height="20"
                    aria-hidden="true"
                    focusable="false"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="m15 18-6-6 6-6" />
                  </svg>
                }
              </button>
              <button
                {...domProps<ComponentPropsWithoutRef<"button">>(controller.getNextProps())}
                className={cn(
                  "wui-media-viewer__button",
                  "wui-media-viewer__turn",
                  "wui-media-viewer__turn--next",
                )}
              >
                {
                  <svg
                    viewBox="0 0 24 24"
                    width="20"
                    height="20"
                    aria-hidden="true"
                    focusable="false"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="m15 18-6-6 6-6" />
                  </svg>
                }
              </button>
            </>
          ) : null}
          <div className={cn("wui-media-viewer__bar", "wui-media-viewer__bar--bottom")}>
            {bottom != null ? (
              controller.getCurrent().map((current, currentIndex) => (
                <Fragment key={currentIndex}>
                  <div className="wui-media-viewer__own">
                    {typeof bottom === "function"
                      ? bottom({
                          item: current.item,
                          index: current.index,
                          pane: controller.getPane(),
                          panes: controller.getPanes(),
                        })
                      : bottom}
                  </div>
                </Fragment>
              ))
            ) : (
              <>
                {controller.getCurrent().map((current, currentIndex) => (
                  <Fragment key={currentIndex}>
                    {caption != null || current.item?.caption != null ? (
                      <div className="wui-media-viewer__caption">
                        {caption != null
                          ? typeof caption === "function"
                            ? caption({ item: current.item, index: current.index })
                            : caption
                          : current.item?.caption}
                      </div>
                    ) : null}
                  </Fragment>
                ))}
                {rail ? (
                  <div
                    {...domProps<ComponentPropsWithoutRef<"div">>(controller.getRailProps())}
                    className="wui-media-viewer__rail"
                  >
                    <div className="wui-media-viewer__thumbs">
                      {controller.getThumbs().map((small) => (
                        <Fragment key={small.key}>
                          <button
                            {...domProps<ComponentPropsWithoutRef<"button">>(
                              controller.getThumbProps(small),
                            )}
                            className="wui-media-viewer__thumb"
                          >
                            {thumb != null ? (
                              typeof thumb === "function" ? (
                                thumb({ item: small.item, index: small.index })
                              ) : (
                                thumb
                              )
                            ) : small.item?.thumbnail != null ? (
                              <img src={small.item?.thumbnail} alt="" decoding="async" />
                            ) : (
                              small.index + 1
                            )}
                          </button>
                        </Fragment>
                      ))}
                    </div>
                  </div>
                ) : null}
                {scrubber ? (
                  <input
                    {...domProps<ComponentPropsWithoutRef<"input">>(controller.getScrubProps())}
                    className="wui-media-viewer__scrub"
                  />
                ) : null}
              </>
            )}
          </div>
          {controller.isOverview() ? (
            <div
              ref={overviewRef}
              {...domProps<ComponentPropsWithoutRef<"div">>(controller.getOverviewProps())}
              className="wui-media-viewer__overview"
            >
              <div
                {...domProps<ComponentPropsWithoutRef<"div">>(controller.getCellsProps())}
                className="wui-media-viewer__cells"
              >
                {controller.getCells().map((place) => (
                  <Fragment key={place.key}>
                    <button
                      {...domProps<ComponentPropsWithoutRef<"button">>(
                        controller.getCellProps(place),
                      )}
                      className="wui-media-viewer__cell"
                    >
                      {cell != null ? (
                        typeof cell === "function" ? (
                          cell({ item: place.item, index: place.index })
                        ) : (
                          cell
                        )
                      ) : place.item?.thumbnail != null ? (
                        <img src={place.item?.thumbnail} alt="" decoding="async" />
                      ) : null}
                      <span className="wui-media-viewer__number">
                        {controller.getCellNumber(place)}
                      </span>
                    </button>
                  </Fragment>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      </MediaViewerContext.Provider>
    );
  }),
  { displayName: "MediaViewer" },
);
