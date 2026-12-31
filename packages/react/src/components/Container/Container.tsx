// Generated from packages/core/src/blueprint/components/container.ts by packages/react/scripts/generate.ts: change the blueprint, not this file.
// @generated fed8862dbcb7a280
"use client";
import { semanticPart } from "@weiui/core";
import { type ComponentPropsWithoutRef, forwardRef, type ReactNode } from "react";
import { Slot } from "../../headless/utils/slot";
import { cn } from "../../utils/cn";

/** Centres its content and bounds its width. */
export interface ContainerProps
  extends Omit<ComponentPropsWithoutRef<"div">, "asChild" | "children" | "maxWidth" | "padding"> {
  /** `none`: it has no padding of its own, for content that brings its own. */
  padding?: "none";
  /** Its greatest inline size: any CSS length ("80ch", "1200px"). */
  maxWidth?: string;
  /** Content constrained to the container's configured maximum width. */
  children?: ReactNode;
  /**
   * Render the single child element in place of this part's own element, with the part's props
   * merged onto it; what the part would render inside it is the child's own.
   */
  asChild?: boolean;
}

/** Centres its content and bounds its width. */
export const Container = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLDivElement, ContainerProps>(function Container(
    { padding, maxWidth, asChild = false, children, className, style, ...rest },
    ref,
  ) {
    const elementProps = {
      ...semanticPart("container", "root"),
      ...rest,
      style: { ...style, ...(maxWidth === undefined ? {} : { maxInlineSize: maxWidth }) },
      className: cn("wui-container", padding === "none" && "wui-p-0", className),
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
  { displayName: "Container" },
);
