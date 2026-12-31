// Generated from packages/core/src/blueprint/components/scroll-area.ts by packages/react/scripts/generate.ts: change the blueprint, not this file.
// @generated 5a2eddfeb9c05f98
"use client";
import {
  cssLength,
  type ScrollAreaController,
  type ScrollAxis,
  type ScrollFollow,
  type ScrollPlace,
  type ScrollPull,
  type SpacingInset,
  scrollAreaStrings as scrollAreaDefaults,
  spacingInset,
} from "@weiui/core";
import {
  type ComponentPropsWithoutRef,
  createContext,
  forwardRef,
  type ReactNode,
  useLayoutEffect,
  useMemo,
  useRef,
} from "react";
import { useScrollArea } from "../../headless/components/ScrollArea/use-scroll-area";
import { useSteady } from "../../headless/hooks/use-core-controller";
import { useFollowingBeforePaint } from "../../headless/hooks/use-page";
import { domProps } from "../../headless/utils/dom-props";
import { mergeRefs } from "../../headless/utils/merge-refs";
import { useGroupStrings, useProvided } from "../../provider/config";
import { cn } from "../../utils/cn";
import { Spinner } from "../Spinner/Spinner";

/** What ScrollArea gives its parts: the same object until something they read changes. */
export const ScrollAreaContext = /* @__PURE__ */ createContext<{
  readonly controller: ScrollAreaController;
} | null>(null);

/**
 * A part of the page that scrolls by itself. It fills the height it is given, and remembers which
 * item its reader was at.
 */
export interface ScrollAreaProps
  extends Omit<
    ComponentPropsWithoutRef<"div">,
    | "align"
    | "anchor"
    | "axis"
    | "children"
    | "controls"
    | "fade"
    | "fadeSize"
    | "follow"
    | "gap"
    | "gutter"
    | "inset"
    | "insetBlock"
    | "itemHeight"
    | "itemWidth"
    | "label"
    | "maxHeight"
    | "onAnchor"
    | "onFollowChange"
    | "onPull"
    | "onReachEnd"
    | "pull"
    | "reachMargin"
    | "restoreKey"
    | "snap"
  > {
  /** Which way it scrolls. */
  axis?: ScrollAxis;
  /**
   * Remembers where its reader was under this name, until the page is left: an area that comes
   * back, or is given the name again, begins there. With another name, or none, it holds something
   * else, which begins at its top. `anchor` is used over it.
   */
  restoreKey?: string;
  /**
   * Where it begins: with this item, this far from the top. Given another one later, it goes there
   * at once, unless that is the one `onAnchor` last told: the reader is there already.
   */
  anchor?: ScrollPlace | null;
  /** What a finger does that pulls it down from its top; `onPull` is called for it. */
  pull?: ScrollPull;
  /**
   * Called when a pull was long enough, with what it asks for. For `refresh`, the sign at the top
   * stays until the promise this gives back is settled.
   */
  onPull?: (pull: ScrollPull) => unknown;
  /** How much is left to scroll, in pixels, as `onReachEnd` is called. */
  reachMargin?: number;
  /**
   * Keeps this item in view, by its key in a VirtualList or its `data-keep`. It stops as soon as
   * the reader scrolls, until `follow` is taken away and given again.
   */
  follow?: ScrollFollow | null;
  /** What it holds. A screen reader finds an area with a name as a region of the page. */
  label?: string;
  /**
   * The room between its sides and what it holds: a step of the spacing scale for both, or two for
   * its start and its end (`[5, 2.5]`; as an attribute, `"5 2.5"`). The scroll bar stays at the
   * edge.
   */
  inset?: SpacingInset;
  /**
   * With `axis="x"`, a lane: its children stand side by side, this far apart (a step of the spacing
   * scale), and the arrow keys go from one to the next.
   */
  gap?: 0 | 0.5 | 1 | 1.5 | 2 | 2.5 | 3 | 3.5 | 4 | 5 | 6 | 8 | 10 | 12 | 16 | 20 | 24;
  /**
   * The room over and under the items of a lane, a step of the spacing scale or two: for their
   * shadows and focus rings, which are cut at its edge.
   */
  insetBlock?: SpacingInset;
  /**
   * How the items of a lane stand beside each other, each as tall as it is. Default: all as tall as
   * the tallest.
   */
  align?: "start" | "center" | "end";
  /**
   * With itemWidth, about how tall the items of a lane are, pixels or a CSS length: those out of
   * sight are then left undrawn and keep that room, so that a long lane costs what a short one does
   * and its height is steady.
   */
  itemHeight?: string | number;
  /**
   * How wide each item of a lane is: pixels, or a CSS length (`80cqi` is 80% of the area,
   * `min(80cqi, 18rem)` at most 18rem). Default: each as wide as it is.
   */
  itemWidth?: string | number;
  /**
   * Its height is that of what it holds, up to this: pixels, or a CSS length. Default: it fills
   * what it stands in.
   */
  maxHeight?: string | number;
  /** Whether what goes on past an edge fades out towards it. */
  fade?: boolean;
  /**
   * How far from the edge it begins to fade: a step of the spacing scale. Default: 1.5rem at the
   * top and the bottom; along the line a quarter of the area, 7rem at most.
   */
  fadeSize?: 0 | 0.5 | 1 | 1.5 | 2 | 2.5 | 3 | 3.5 | 4 | 5 | 6 | 8 | 10 | 12 | 16 | 20 | 24;
  /**
   * Whether it keeps the room of its scroll bar where nothing is left to scroll, so that what it
   * holds stays where it is as it becomes longer or shorter.
   */
  gutter?: boolean;
  /**
   * Where it comes to rest: `start` with an item at its start; `center` with one of its children at
   * a time, each as large as the view, and no scroll bar.
   */
  snap?: "start" | "center";
  /** Whether an area that scrolls along the line has a button at each end, for a mouse. */
  controls?: boolean;
  /** Called with where the reader is, each time the scrolling stops and as the area goes. */
  onAnchor?: (place: ScrollPlace) => void;
  /**
   * Called when little is left to scroll to, the time to add more: once for what it holds, and
   * again as the reader comes back from farther up.
   */
  onReachEnd?: () => void;
  /** Called with `false` when the reader scrolls away from what is followed. */
  onFollowChange?: (following: boolean) => void;
  /**
   * What scrolls: anything, or a VirtualList. An item marked `data-keep` with its ID is one the
   * area knows its reader by.
   */
  children?: ReactNode;
}

/**
 * A part of the page that scrolls by itself. It fills the height it is given, and remembers which
 * item its reader was at.
 */
export const ScrollArea = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLDivElement, ScrollAreaProps>(function ScrollArea(
    {
      axis = "y",
      restoreKey,
      anchor,
      pull,
      onPull,
      reachMargin = 1200,
      follow,
      label,
      inset,
      gap,
      insetBlock,
      align,
      itemHeight,
      itemWidth,
      maxHeight,
      fade = false,
      fadeSize,
      gutter = false,
      snap,
      controls = false,
      onAnchor,
      onReachEnd,
      onFollowChange,
      "aria-label": attrAriaLabel,
      "aria-labelledby": attrAriaLabelledby,
      children,
      className,
      style,
      ...rest
    },
    ref,
  ) {
    const scrollAreaStrings = useGroupStrings("scrollArea", scrollAreaDefaults);
    const weiui = useProvided();
    const viewportRef = useRef<HTMLDivElement>(null);
    const contentRef = useRef<HTMLDivElement>(null);
    const controller = useScrollArea({
      axis,
      label: label ?? attrAriaLabel,
      labelledBy: attrAriaLabelledby,
      restoreKey,
      anchor,
      onAnchor: (place: ScrollPlace) => onAnchor?.(place),
      pull,
      onPull,
      onReachEnd: () => onReachEnd?.(),
      reachMargin,
      lane: axis === "x" && (gap != null || itemWidth != null),
      follow,
      onFollowChange: (following: boolean) => onFollowChange?.(following),
    });
    useLayoutEffect(() => {
      const release: unknown = controller.observe(viewportRef.current, contentRef.current);
      return typeof release === "function" ? (release as () => void) : undefined;
    }, [controller]);
    const effect1 = controller.getRules();
    useFollowingBeforePaint(effect1, () => controller.sync());
    const setRef = useMemo(() => mergeRefs<HTMLDivElement>(ref, viewportRef), [ref]);
    const provided = useSteady({ controller }, [controller, weiui]);
    const wuiScrollAreaInsetStyle = spacingInset(inset);
    const wuiScrollAreaFadeSizeStyle = spacingInset(fadeSize);
    const maxBlockSizeStyle = cssLength(maxHeight);
    const wuiScrollAreaGapStyle = spacingInset(gap);
    const wuiScrollAreaItemStyle = cssLength(itemWidth);
    const wuiScrollAreaItemHeightStyle = cssLength(itemHeight);
    const wuiScrollAreaInsetBlockStyle = spacingInset(insetBlock);
    return (
      <ScrollAreaContext.Provider value={provided}>
        <div
          {...domProps<ComponentPropsWithoutRef<"div">>(controller.getRootProps(), {
            style: {
              ...style,
              ...(wuiScrollAreaInsetStyle === undefined
                ? {}
                : { "--wui-scroll-area-inset": wuiScrollAreaInsetStyle }),
              ...(wuiScrollAreaFadeSizeStyle === undefined
                ? {}
                : { "--wui-scroll-area-fade-size": wuiScrollAreaFadeSizeStyle }),
              ...(maxBlockSizeStyle === undefined ? {} : { maxBlockSize: maxBlockSizeStyle }),
              ...(wuiScrollAreaGapStyle === undefined
                ? {}
                : { "--wui-scroll-area-gap": wuiScrollAreaGapStyle }),
              ...(wuiScrollAreaItemStyle === undefined
                ? {}
                : { "--wui-scroll-area-item": wuiScrollAreaItemStyle }),
              ...(wuiScrollAreaItemHeightStyle === undefined
                ? {}
                : { "--wui-scroll-area-item-height": wuiScrollAreaItemHeightStyle }),
              ...(wuiScrollAreaInsetBlockStyle === undefined
                ? {}
                : { "--wui-scroll-area-inset-block": wuiScrollAreaInsetBlockStyle }),
            },
          })}
          className={cn(
            "wui-scroll-area",
            !(axis === "x" || maxHeight != null) && "wui-scroll-area--fill",
            maxHeight != null && "wui-scroll-area--bounded",
            controls && axis === "x" && "wui-scroll-area--controls",
            axis === "x" && (gap != null || itemWidth != null) && "wui-scroll-area--lane",
            axis === "x" &&
              (gap != null || itemWidth != null) &&
              align != null &&
              align !== undefined &&
              `wui-scroll-area--align-${align}`,
            axis === "x" &&
              (gap != null || itemWidth != null) &&
              itemHeight != null &&
              itemWidth != null &&
              "wui-scroll-area--sparing",
            fade && "wui-scroll-area--fade",
            gutter && "wui-scroll-area--gutter",
            snap !== undefined && `wui-scroll-area--snap-${snap}`,
            className,
          )}
        >
          <div
            ref={setRef}
            {...domProps<ComponentPropsWithoutRef<"div">>(controller.getViewportProps(), rest)}
            className="wui-scroll-area__viewport"
          >
            <div
              ref={contentRef}
              {...domProps<ComponentPropsWithoutRef<"div">>(controller.getContentProps())}
              className="wui-scroll-area__content"
            >
              {children}
            </div>
          </div>
          {controls && axis === "x" ? (
            <>
              <button
                {...domProps<ComponentPropsWithoutRef<"button">>(controller.getPreviousProps(), {
                  "aria-label": scrollAreaStrings.previous,
                })}
                className={cn("wui-scroll-area__control", "wui-scroll-area__control--previous")}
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
                {...domProps<ComponentPropsWithoutRef<"button">>(controller.getNextProps(), {
                  "aria-label": scrollAreaStrings.next,
                })}
                className={cn("wui-scroll-area__control", "wui-scroll-area__control--next")}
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
          {!(controller.getState().refresh === "none") ? (
            <div
              {...domProps<ComponentPropsWithoutRef<"div">>(controller.getRefreshProps())}
              className="wui-scroll-area__refresh"
            >
              <Spinner />
            </div>
          ) : null}
        </div>
      </ScrollAreaContext.Provider>
    );
  }),
  { displayName: "ScrollArea" },
);
