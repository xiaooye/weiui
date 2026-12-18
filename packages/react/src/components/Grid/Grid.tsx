// Generated from packages/core/src/blueprint/components/grid.ts by packages/react/scripts/generate.ts: change the blueprint, not this file.
// @generated da5e6394e2e81496
"use client";
import { gridColumns, semanticPart } from "@weiui/core";
import { type ComponentPropsWithoutRef, forwardRef, type ReactNode } from "react";
import { Slot } from "../../headless/utils/slot";
import { cn } from "../../utils/cn";

/** Lays its content out in equal columns. */
export interface GridProps
  extends Omit<ComponentPropsWithoutRef<"div">, "asChild" | "children" | "columns" | "gap"> {
  /** The number of equal columns, or a `grid-template-columns` value as written. */
  columns?: string | number;
  /** The gap between its items: a spacing token step (0–8). */
  gap?: number;
  children?: ReactNode;
  /**
   * Render the single child element in place of this part's own element, with the part's props
   * merged onto it; what the part would render inside it is the child's own.
   */
  asChild?: boolean;
}

/** Lays its content out in equal columns. */
export const Grid = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLDivElement, GridProps>(function Grid(
    { columns, gap, asChild = false, children, className, style, ...rest },
    ref,
  ) {
    const gridTemplateColumnsStyle = gridColumns(columns);
    const gapStyle = gap === undefined ? undefined : `var(--wui-spacing-${gap})`;
    const elementProps = {
      ...semanticPart("grid", "root"),
      ...rest,
      style: {
        ...style,
        ...(gridTemplateColumnsStyle === undefined
          ? {}
          : { gridTemplateColumns: gridTemplateColumnsStyle }),
        ...(gapStyle === undefined ? {} : { gap: gapStyle }),
      },
      className: cn("wui-grid", className),
    } as const;
    return asChild ? (
      <Slot ref={ref} {...elementProps}>
        {children}
      </Slot>
    ) : (
      <div ref={ref} {...elementProps}>
        {children}
      </div>
    );
  }),
  { displayName: "Grid" },
);
