// Generated from packages/core/src/blueprint/components/list.ts by packages/react/scripts/generate.ts: change the blueprint, not this file.
// @generated bf22f000ac544dea
"use client";
import { holdOrder, lastMove, listStrings as listDefaults, semanticPart } from "@weiui/core";
import {
  type ComponentPropsWithoutRef,
  createContext,
  forwardRef,
  type ReactNode,
  useEffect,
  useMemo,
  useRef,
} from "react";
import { useLatest } from "../../headless/hooks/use-core-controller";
import { mergeRefs } from "../../headless/utils/merge-refs";
import { Slot } from "../../headless/utils/slot";
import { useGroupStrings } from "../../provider/config";
import { cn } from "../../utils/cn";

/** What List gives the parts inside it. */
export const ListContext = /* @__PURE__ */ createContext<{
  readonly density: "dense" | "comfortable" | "relaxed";
} | null>(null);

/**
 * Items one above another, their ends lined up, a thin line between rows. Give it a name. With
 * `onReorder` a reader moves an item by its `handle`, with a finger, a mouse or the arrow keys:
 * it is told `from` and `to`, and you put your data in that order.
 */
export interface ListProps
  extends Omit<
    ComponentPropsWithoutRef<"div">,
    "asChild" | "children" | "density" | "label" | "onReorder"
  > {
  /**
   * How much room its rows take. `dense` is for a line of text each, `comfortable` for a cover
   * beside two lines, `relaxed` for longer text beside a picture, level with its top.
   */
  density?: "dense" | "comfortable" | "relaxed";
  /** What the items are, for a screen reader. */
  label?: string;
  /** Handles the reorder event. */
  onReorder?: (detail: ReturnType<typeof lastMove>) => void;
  /** ListItem parts, each alone or in the context trigger of its menu. */
  children?: ReactNode;
  /**
   * Render the single child element in place of this part's own element, with the part's props
   * merged onto it; what the part would render inside it is the child's own.
   */
  asChild?: boolean;
}

/**
 * Items one above another, their ends lined up, a thin line between rows. Give it a name. With
 * `onReorder` a reader moves an item by its `handle`, with a finger, a mouse or the arrow keys:
 * it is told `from` and `to`, and you put your data in that order.
 */
export const List = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLDivElement, ListProps>(function List(
    { density = "comfortable", label, onReorder, asChild = false, children, className, ...rest },
    ref,
  ) {
    const listStrings = useGroupStrings("list", listDefaults);
    const elementRef = useRef<HTMLDivElement>(null);
    const effect0 = onReorder !== undefined;
    const effect0Arg0 = useLatest(() => onReorder?.(lastMove(elementRef.current)));
    const effect0Arg1 = listStrings.moved;
    useEffect(() => {
      if (!effect0) return undefined;
      const release: unknown = holdOrder(
        elementRef.current,
        () => effect0Arg0.current(),
        effect0Arg1,
      );
      return typeof release === "function" ? (release as () => void) : undefined;
    }, [effect0, effect0Arg0, effect0Arg1]);
    const setRef = useMemo(() => mergeRefs<HTMLDivElement>(ref, elementRef), [ref]);
    const elementProps = {
      ...semanticPart("list", "root"),
      role: "list",
      "aria-label": label,
      ...rest,
      className: cn("wui-list", className),
    } as const;
    return (
      <ListContext.Provider value={{ density }}>
        {asChild ? (
          <Slot ref={setRef} {...elementProps}>
            {children}
          </Slot>
        ) : (
          <div ref={setRef} {...elementProps}>
            {children}
          </div>
        )}
      </ListContext.Provider>
    );
  }),
  { displayName: "List" },
);
