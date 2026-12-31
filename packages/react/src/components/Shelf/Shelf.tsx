// Generated from packages/core/src/blueprint/components/shelf.ts by packages/react/scripts/generate.ts: change the blueprint, not this file.
// @generated 3064383e9e0ea092
"use client";
import type { ShelfController, ShelfSection } from "@weiui/core";
import {
  type ComponentPropsWithoutRef,
  createContext,
  Fragment,
  forwardRef,
  type ReactNode,
  useContext,
  useLayoutEffect,
  useMemo,
  useRef,
} from "react";
import { useShelf } from "../../headless/components/Shelf/use-shelf";
import { useFollowingBeforePaint } from "../../headless/hooks/use-page";
import { domProps } from "../../headless/utils/dom-props";
import { mergeRefs, refWith } from "../../headless/utils/merge-refs";
import { SlotContent } from "../../headless/utils/slot-content";
import { cn } from "../../utils/cn";
import { ScrollAreaContext } from "../ScrollArea/ScrollArea";

/** What Shelf gives its parts: a new object each render, so that each reads the controller afresh. */
const ShelfContext = /* @__PURE__ */ createContext<{ readonly controller: ShelfController } | null>(
  null,
);

/**
 * Covers in as many columns as fit, in sections that fold: hundreds or thousands of them, of
 * which only those near the view are on the page. It stands in a ScrollArea.
 */
export interface ShelfProps
  extends Omit<
    ComponentPropsWithoutRef<"div">,
    | "children"
    | "current"
    | "defaultFolds"
    | "estimateSize"
    | "folds"
    | "gap"
    | "headingLevel"
    | "label"
    | "lanes"
    | "maxLanes"
    | "minItemWidth"
    | "onFoldsChange"
    | "onReachEnd"
    | "overscan"
    | "sections"
  > {
  sections: readonly ShelfSection[];
  /**
   * The owner's folds, while it holds one: shown as given, and changes are only reported. With
   * `onFoldsChange`, the owner holds it.
   */
  folds?: Readonly<Record<string, boolean>>;
  /** What is folded (`true`) or opened at first, by the section's ID. */
  defaultFolds?: Readonly<Record<string, boolean>>;
  /** The least an entry is wide, in pixels: there are as many side by side as fit. */
  minItemWidth?: number;
  /** The most side by side. */
  maxLanes?: number;
  /** How many side by side, whatever the width. */
  lanes?: number;
  /** The room between two entries, in pixels. */
  gap?: number;
  /** How tall an entry is at a width, until one has been on the page. */
  estimateSize?: (width: number) => number;
  overscan?: number;
  /**
   * The entry the reader is at, by its ID: its section is open, and the shelf opens with it in the
   * middle of the view.
   */
  current?: string;
  label?: string;
  /** The level of the sections' headings in the page's outline. */
  headingLevel?: 2 | 3 | 4 | 5 | 6;
  /** Called with the folds an interaction asks for. */
  onFoldsChange?: (folds: Readonly<Record<string, boolean>>) => void;
  /** Handles the reachEnd event. */
  onReachEnd?: () => void;
  /** One entry, for its `id`: a PosterCard, any other of one height. */
  children?: ReactNode | ((scope: { id: ReturnType<ShelfController["getId"]> }) => ReactNode);
}

/** Its element, with what its owner may call on it. */
export type ShelfHandle = HTMLDivElement & Pick<ShelfController, "scrollToKey">;

/**
 * Covers in as many columns as fit, in sections that fold: hundreds or thousands of them, of
 * which only those near the view are on the page. It stands in a ScrollArea.
 */
export const Shelf = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<ShelfHandle, ShelfProps>(function Shelf(
    {
      sections,
      folds,
      defaultFolds,
      minItemWidth = 150,
      maxLanes,
      lanes,
      gap = 16,
      estimateSize,
      overscan,
      current,
      label,
      headingLevel = 2,
      onFoldsChange,
      onReachEnd,
      children,
      className,
      ...rest
    },
    ref,
  ) {
    const scrollArea = useContext(ScrollAreaContext);
    const elementRef = useRef<HTMLDivElement>(null);
    const controller = useShelf({
      sections,
      folds,
      defaultFolds,
      onFoldsChange,
      minItemWidth,
      maxLanes,
      lanes,
      gap,
      estimateSize,
      overscan,
      current,
      label,
      onReachEnd: () => onReachEnd?.(),
      area: scrollArea?.controller,
    });
    useLayoutEffect(() => {
      const release: unknown = controller.observe(elementRef.current);
      return typeof release === "function" ? (release as () => void) : undefined;
    }, [controller]);
    const effect1 = controller.getRevision();
    useFollowingBeforePaint(effect1, () => controller.rendered());
    const handleRef = useMemo(
      () =>
        refWith<HTMLDivElement, Pick<ShelfController, "scrollToKey">>(ref, {
          scrollToKey: controller.scrollToKey,
        }),
      [ref, controller],
    );
    const setRef = useMemo(() => mergeRefs<HTMLDivElement>(handleRef, elementRef), [handleRef]);
    const Tag = `h${headingLevel}` as const;
    return (
      <ShelfContext.Provider value={{ controller }}>
        <div
          ref={setRef}
          {...domProps<ComponentPropsWithoutRef<"div">>(controller.getRootProps(), rest)}
          className={cn("wui-virtual-list", className)}
        >
          {controller.getRows().map((row) => (
            <Fragment key={row.key}>
              <div
                {...domProps<ComponentPropsWithoutRef<"div">>(controller.getItemProps(row))}
                className="wui-virtual-list__item"
              >
                <div
                  {...domProps<ComponentPropsWithoutRef<"div">>(controller.getRowProps())}
                  className="wui-virtual-list__row"
                >
                  {row.id != null ? (
                    <SlotContent render={children} scope={{ id: controller.getId(row) }} />
                  ) : (
                    <Tag className="wui-shelf__heading">
                      {row.section?.collapsible ? (
                        <button
                          {...domProps<ComponentPropsWithoutRef<"button">>(
                            controller.getTriggerProps(row.section),
                          )}
                          className="wui-shelf__trigger"
                        >
                          {row.section?.title}{" "}
                          <span className="wui-shelf__count">
                            {controller.getCount(row.section)}
                          </span>
                          <span aria-hidden="true" className="wui-shelf__icon">
                            {"▾"}
                          </span>
                        </button>
                      ) : (
                        <>
                          {row.section?.title}{" "}
                          <span className="wui-shelf__count">
                            {controller.getCount(row.section)}
                          </span>
                        </>
                      )}
                    </Tag>
                  )}
                </div>
              </div>
            </Fragment>
          ))}
        </div>
      </ShelfContext.Provider>
    );
  }),
  { displayName: "Shelf" },
);
