// Generated from packages/core/src/blueprint/components/list.ts by packages/react/scripts/generate.ts: change the blueprint, not this file.
// @generated 70f00f7a8cf74d5a
"use client";
import { semanticPart } from "@weiui/core";
import { type ComponentPropsWithoutRef, createContext, forwardRef, type ReactNode } from "react";
import { Slot } from "../../headless/utils/slot";
import { cn } from "../../utils/cn";

/** What List gives the parts inside it. */
export const ListContext = /* @__PURE__ */ createContext<{
  readonly density: "dense" | "comfortable" | "relaxed";
} | null>(null);

/** Items one above another, their ends lined up, a thin line between rows. Give it a name. */
export interface ListProps
  extends Omit<ComponentPropsWithoutRef<"div">, "asChild" | "children" | "density" | "label"> {
  /**
   * How much room its rows take. `dense` is for a line of text each, `comfortable` for a cover
   * beside two lines, `relaxed` for longer text beside a picture, level with its top.
   */
  density?: "dense" | "comfortable" | "relaxed";
  /** What the items are, for a screen reader. */
  label?: string;
  /** ListItem parts, each alone or in the context trigger of its menu. */
  children?: ReactNode;
  /**
   * Render the single child element in place of this part's own element, with the part's props
   * merged onto it; what the part would render inside it is the child's own.
   */
  asChild?: boolean;
}

/** Items one above another, their ends lined up, a thin line between rows. Give it a name. */
export const List = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLDivElement, ListProps>(function List(
    { density = "comfortable", label, asChild = false, children, className, ...rest },
    ref,
  ) {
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
          <Slot ref={ref} {...elementProps}>
            {children}
          </Slot>
        ) : (
          <div ref={ref} {...elementProps}>
            {children}
          </div>
        )}
      </ListContext.Provider>
    );
  }),
  { displayName: "List" },
);
