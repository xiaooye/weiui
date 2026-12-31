// Generated from packages/core/src/blueprint/components/media-viewer.ts by packages/react/scripts/generate.ts: change the blueprint, not this file.
// @generated fcc8b8ddbfa56399
"use client";
import type { MediaViewerController, MediaViewerItem, MediaViewerLayout } from "@weiui/core";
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
import { useFollowingBeforePaint } from "../../headless/hooks/use-page";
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
    | "at"
    | "caption"
    | "children"
    | "coverAlone"
    | "defaultAt"
    | "defaultPlaying"
    | "interval"
    | "items"
    | "label"
    | "layout"
    | "onAtChange"
    | "onClose"
    | "onPastEnd"
    | "onPlayingChange"
    | "onTap"
    | "origin"
    | "overlay"
    | "playing"
    | "preload"
    | "rail"
    | "rtl"
    | "scrubber"
    | "slideshow"
    | "tapSides"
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
  /** Whether a press near a side turns, and only one in the middle shows or hides the bars. */
  tapSides?: boolean;
  /**
   * A single press on the pictures, at a share of the width and the height. Answering `true` takes
   * it over.
   */
  onTap?: (x: number, y: number) => boolean;
  /** A turn past the last picture (1), or before the first (-1): another chapter. */
  onPastEnd?: (way: 1 | -1) => void;
  /** The element a picture was opened from, which it comes out of and goes back into. */
  origin?: (item: MediaViewerItem, index: number) => unknown;
  /** What it is, for a screen reader. */
  label?: string;
  /** Shows a rail of small pictures, those near the one that is looked at. */
  rail?: boolean;
  /** Shows a line to go along all pictures on, for more than a few. */
  scrubber?: boolean;
  /** Shows the button that has it go on by itself. */
  slideshow?: boolean;
  /** Called with the at an interaction asks for. */
  onAtChange?: (at: number) => void;
  /** Called with the playing an interaction asks for. */
  onPlayingChange?: (playing: boolean) => void;
  /** It was pulled away, closed by its button or by Escape, and is back where it came from. */
  onClose?: () => void;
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
  Pick<MediaViewerController, "goTo" | "turn" | "zoomTo" | "close">;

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
      preload = 1,
      playing,
      defaultPlaying = false,
      interval = 5000,
      tapSides = false,
      onTap,
      onPastEnd,
      origin,
      label,
      rail = false,
      scrubber = false,
      slideshow = false,
      onAtChange,
      onPlayingChange,
      onClose,
      overlay,
      actions,
      caption,
      children,
      className,
      ...rest
    },
    ref,
  ) {
    const elementRef = useRef<HTMLDivElement>(null);
    const controller = useMediaViewer({
      items,
      at,
      defaultAt,
      onAtChange,
      layout,
      rtl,
      coverAlone,
      preload,
      playing,
      defaultPlaying,
      onPlayingChange,
      interval,
      tapSides,
      onTap,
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
    const handleRef = useMemo(
      () =>
        refWith<HTMLDivElement, Pick<MediaViewerController, "goTo" | "turn" | "zoomTo" | "close">>(
          ref,
          {
            goTo: controller.goTo,
            turn: controller.turn,
            zoomTo: controller.zoomTo,
            close: controller.close,
          },
        ),
      [ref, controller],
    );
    const setRef = useMemo(() => mergeRefs<HTMLDivElement>(handleRef, elementRef), [handleRef]);
    return (
      <MediaViewerContext.Provider value={{ controller }}>
        <div
          ref={setRef}
          {...domProps<ComponentPropsWithoutRef<"div">>(controller.getRootProps(), rest)}
          className={cn("wui-media-viewer", "dark", className)}
        >
          <div
            {...domProps<ComponentPropsWithoutRef<"div">>(controller.getBackdropProps())}
            className="wui-media-viewer__backdrop"
          />
          <div
            {...domProps<ComponentPropsWithoutRef<"div">>(controller.getStageProps())}
            className="wui-media-viewer__stage"
          >
            {controller.isStrip() ? (
              <>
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
              </>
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
            <span aria-live="polite" className="wui-media-viewer__count">
              {controller.getCountText()}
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
              <div className="wui-media-viewer__rail">
                {controller.getThumbs().map((thumb) => (
                  <Fragment key={thumb.key}>
                    <button
                      {...domProps<ComponentPropsWithoutRef<"button">>(
                        controller.getThumbProps(thumb),
                      )}
                      className="wui-media-viewer__thumb"
                    >
                      {thumb.item?.thumbnail != null ? (
                        <img src={thumb.item?.thumbnail} alt="" decoding="async" />
                      ) : (
                        thumb.index + 1
                      )}
                    </button>
                  </Fragment>
                ))}
              </div>
            ) : null}
            {scrubber ? (
              <input
                {...domProps<ComponentPropsWithoutRef<"input">>(controller.getScrubProps())}
                className="wui-media-viewer__scrub"
              />
            ) : null}
          </div>
        </div>
      </MediaViewerContext.Provider>
    );
  }),
  { displayName: "MediaViewer" },
);
