// Generated from packages/core/src/blueprint/components/aspect-ratio.ts by packages/react/scripts/generate.ts: change the blueprint, not this file.
// @generated 2b3e976cef71432f
"use client";
import { semanticPart } from "@weiui/core";
import { type ComponentPropsWithoutRef, forwardRef, type ReactNode } from "react";
import { Slot } from "../../headless/utils/slot";
import { cn } from "../../utils/cn";

/** Holds its content to one ratio of width to height. */
export interface AspectRatioProps
  extends Omit<ComponentPropsWithoutRef<"div">, "asChild" | "children" | "ratio"> {
  /** The ratio, width over height. */
  ratio?: number;
  /** Media or other content constrained to the specified aspect ratio. */
  children?: ReactNode;
  /**
   * Render the single child element in place of this part's own element, with the part's props
   * merged onto it; what the part would render inside it is the child's own.
   */
  asChild?: boolean;
}

/** Holds its content to one ratio of width to height. */
export const AspectRatio = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLDivElement, AspectRatioProps>(function AspectRatio(
    { ratio = 1.7777777777777777, asChild = false, children, className, style, ...rest },
    ref,
  ) {
    const elementProps = {
      ...semanticPart("aspect-ratio", "root"),
      ...rest,
      style: { ...style, ...(ratio === undefined ? {} : { aspectRatio: ratio }) },
      className: cn("wui-aspect-ratio", className),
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
  { displayName: "AspectRatio" },
);
