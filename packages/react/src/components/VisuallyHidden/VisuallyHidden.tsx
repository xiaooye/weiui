// Generated from packages/core/src/blueprint/components/visually-hidden.ts by packages/react/scripts/generate.ts: change the blueprint, not this file.
// @generated 58c329f00632ac3d
"use client";
import { semanticPart } from "@weiui/core";
import { type ComponentPropsWithoutRef, forwardRef, type ReactNode } from "react";
import { Slot } from "../../headless/utils/slot";
import { cn } from "../../utils/cn";

/** Read by assistive technology, and not shown. */
export interface VisuallyHiddenProps
  extends Omit<ComponentPropsWithoutRef<"span">, "asChild" | "children"> {
  /** Content made visually hidden while remaining available to assistive technology. */
  children?: ReactNode;
  /**
   * Render the single child element in place of this part's own element, with the part's props
   * merged onto it; what the part would render inside it is the child's own.
   */
  asChild?: boolean;
}

/** Read by assistive technology, and not shown. */
export const VisuallyHidden = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLSpanElement, VisuallyHiddenProps>(function VisuallyHidden(
    { asChild = false, children, className, ...rest },
    ref,
  ) {
    const elementProps = {
      ...semanticPart("visually-hidden", "root"),
      ...rest,
      className: cn("wui-sr-only", className),
    } as const;
    return asChild ? (
      <Slot ref={ref} {...elementProps}>
        {children}
      </Slot>
    ) : (
      <span ref={ref} {...elementProps}>
        {children}
      </span>
    );
  }),
  { displayName: "VisuallyHidden" },
);
