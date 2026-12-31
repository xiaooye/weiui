// Generated from packages/core/src/blueprint/components/virtual-list.ts by packages/react/scripts/generate.ts: change the blueprint, not this file.
// @generated 78a9cb432eccb678
"use client";
import {
  holdOrder,
  lastMove,
  listStrings as listDefaults,
  type RowKey,
  type VirtualListController,
} from "@weiui/core";
import {
  type ComponentPropsWithoutRef,
  createContext,
  Fragment,
  forwardRef,
  type ReactNode,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
} from "react";
import { useVirtualList } from "../../headless/components/VirtualList/use-virtual-list";
import { useLatest } from "../../headless/hooks/use-core-controller";
import { useFollowingBeforePaint } from "../../headless/hooks/use-page";
import { domProps } from "../../headless/utils/dom-props";
import { mergeRefs, refWith } from "../../headless/utils/merge-refs";
import { SlotContent } from "../../headless/utils/slot-content";
import { useGroupStrings } from "../../provider/config";
import { cn } from "../../utils/cn";
import { ScrollAreaContext } from "../ScrollArea/ScrollArea";

/** What VirtualList gives its parts: a new object each render, so that each reads the controller afresh. */
const VirtualListContext = /* @__PURE__ */ createContext<{
  readonly controller: VirtualListController;
} | null>(null);

/**
 * A list of hundreds or thousands of rows, of which only those near the view are on the page. It
 * stands in a ScrollArea. Listened to, `reorder` lets a row be dragged by the `handle` of its
 * ListItem.
 */
export interface VirtualListProps
  extends Omit<
    ComponentPropsWithoutRef<"div">,
    | "children"
    | "count"
    | "estimateSize"
    | "gap"
    | "getKey"
    | "isHeading"
    | "isWide"
    | "label"
    | "lanes"
    | "maxLanes"
    | "minLaneWidth"
    | "onReachEnd"
    | "onReorder"
    | "overscan"
    | "rowGap"
  > {
  /** How many rows there are. */
  count: number;
  /**
   * What tells the row at an index from every other, wherever it stands: its ID. Rows that come in
   * before the others are then known as new.
   */
  getKey?: (index: number) => RowKey;
  /**
   * How tall a row is, in pixels, until it has been on the page: a guess for all, or a function of
   * its index and the width of its lane. The nearer, the steadier the scroll bar.
   */
  estimateSize?: number | ((index: number, laneWidth: number) => number);
  /** How many lanes the rows stand in. Without it, as many as `minLaneWidth` lets in, or one. */
  lanes?: number;
  /** The least a lane is wide, in pixels: there are as many as fit. */
  minLaneWidth?: number;
  /** The most lanes `minLaneWidth` makes. */
  maxLanes?: number;
  /** The room between two lanes, in pixels. */
  gap?: number;
  /** The room between two rows, in pixels. */
  rowGap?: number;
  /**
   * Whether the row at an index is a heading: it takes all lanes, the rows after it start level,
   * and it stays at the top of the view for as long as they show.
   */
  isHeading?: (index: number) => boolean;
  /**
   * Whether the row at an index takes all lanes, a large first card in a wall: the rows after it
   * start level. Unlike a heading it goes with the others.
   */
  isWide?: (index: number) => boolean;
  /** How many screens of rows are on the page above the view, and below it. */
  overscan?: number;
  /** What the rows are, for a screen reader. */
  label?: string;
  /**
   * Called as the rows on the page come within a few of the last: time to load more. Once for each
   * `count`.
   */
  onReachEnd?: () => void;
  /** Handles the reorder event. */
  onReorder?: (detail: ReturnType<typeof lastMove>) => void;
  /** One row, for its `index`: a ListItem, a Card, any other. It is as tall as it needs to be. */
  children?:
    | ReactNode
    | ((scope: {
        index: NonNullable<
          NonNullable<ReturnType<VirtualListController["getItems"]>> extends readonly (infer Each)[]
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
export type VirtualListHandle = HTMLDivElement & Pick<VirtualListController, "scrollToKey">;

/**
 * A list of hundreds or thousands of rows, of which only those near the view are on the page. It
 * stands in a ScrollArea. Listened to, `reorder` lets a row be dragged by the `handle` of its
 * ListItem.
 */
export const VirtualList = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<VirtualListHandle, VirtualListProps>(function VirtualList(
    {
      count,
      getKey,
      estimateSize = 48,
      lanes,
      minLaneWidth,
      maxLanes,
      gap = 0,
      rowGap,
      isHeading,
      isWide,
      overscan = 1,
      label,
      onReachEnd,
      onReorder,
      "aria-label": attrAriaLabel,
      children,
      className,
      ...rest
    },
    ref,
  ) {
    const scrollArea = useContext(ScrollAreaContext);
    const listStrings = useGroupStrings("list", listDefaults);
    const elementRef = useRef<HTMLDivElement>(null);
    const controller = useVirtualList({
      count,
      getKey,
      estimateSize,
      lanes,
      minLaneWidth,
      maxLanes,
      gap,
      rowGap,
      isHeading,
      isWide,
      overscan,
      label: label ?? attrAriaLabel,
      area: scrollArea?.controller,
      onReachEnd: () => onReachEnd?.(),
    });
    useLayoutEffect(() => {
      const release: unknown = controller.observe(elementRef.current);
      return typeof release === "function" ? (release as () => void) : undefined;
    }, [controller]);
    const effect1 = controller.getRevision();
    useFollowingBeforePaint(effect1, () => controller.rendered());
    const effect2 = onReorder !== undefined;
    const effect2Arg0 = useLatest(() => onReorder?.(lastMove(elementRef.current)));
    const effect2Arg1 = listStrings.moved;
    useEffect(() => {
      if (!effect2) return undefined;
      const release: unknown = holdOrder(
        elementRef.current,
        () => effect2Arg0.current(),
        effect2Arg1,
      );
      return typeof release === "function" ? (release as () => void) : undefined;
    }, [effect2, effect2Arg0, effect2Arg1]);
    const handleRef = useMemo(
      () =>
        refWith<HTMLDivElement, Pick<VirtualListController, "scrollToKey">>(ref, {
          scrollToKey: controller.scrollToKey,
        }),
      [ref, controller],
    );
    const setRef = useMemo(() => mergeRefs<HTMLDivElement>(handleRef, elementRef), [handleRef]);
    return (
      <VirtualListContext.Provider value={{ controller }}>
        <div
          ref={setRef}
          {...domProps<ComponentPropsWithoutRef<"div">>(controller.getRootProps(), rest)}
          className={cn("wui-virtual-list", className)}
        >
          {controller.getItems().map((row) => (
            <Fragment key={row.key}>
              <div
                {...domProps<ComponentPropsWithoutRef<"div">>(controller.getItemProps(row))}
                className="wui-virtual-list__item"
              >
                <div
                  {...domProps<ComponentPropsWithoutRef<"div">>(controller.getRowProps())}
                  className="wui-virtual-list__row"
                >
                  <SlotContent render={children} scope={{ index: row.index }} />
                </div>
              </div>
            </Fragment>
          ))}
        </div>
      </VirtualListContext.Provider>
    );
  }),
  { displayName: "VirtualList" },
);
