// Generated from packages/core/src/blueprint/components/stack.ts by packages/react/scripts/generate.ts: change the blueprint, not this file.
// @generated a7f65b76ecce97fa
"use client";
import { semanticPart } from "@weiui/core";
import { type ComponentPropsWithoutRef, forwardRef, type ReactNode } from "react";
import { Slot } from "../../headless/utils/slot";
import { cn } from "../../utils/cn";

/** The classes of Stack's variants, by prop and value. */
const stackVariants = { direction: { column: "", row: "wui-stack--row" } } as const;

export interface StackProps
  extends Omit<
    ComponentPropsWithoutRef<"div">,
    "asChild" | "children" | "direction" | "gap" | "wrap"
  > {
  /** The gap between children: a spacing token step (0–8). */
  gap?: number;
  direction?: "column" | "row";
  wrap?: boolean;
  children?: ReactNode;
  /**
   * Render the single child element in place of this part's own element, with the part's props
   * merged onto it; what the part would render inside it is the child's own.
   */
  asChild?: boolean;
}

export const Stack = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLDivElement, StackProps>(function Stack(
    {
      gap,
      direction = "column",
      wrap = false,
      asChild = false,
      children,
      className,
      style,
      ...rest
    },
    ref,
  ) {
    const gapStyle = gap === undefined ? undefined : `var(--wui-spacing-${gap})`;
    const elementProps = {
      ...semanticPart("stack", "root"),
      ...rest,
      style: { ...style, ...(gapStyle === undefined ? {} : { gap: gapStyle }) },
      className: cn(
        "wui-stack",
        stackVariants.direction[direction],
        wrap && "wui-stack--wrap",
        className,
      ),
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
  { displayName: "Stack" },
);
