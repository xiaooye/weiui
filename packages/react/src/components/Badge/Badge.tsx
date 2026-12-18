// Generated from packages/core/src/blueprint/components/badge.ts by packages/react/scripts/generate.ts: change the blueprint, not this file.
// @generated 13494debd72987c6
"use client";
import { semanticPart } from "@weiui/core";
import { type ComponentPropsWithoutRef, forwardRef, type ReactNode } from "react";
import { Slot } from "../../headless/utils/slot";
import { cn } from "../../utils/cn";

/** The classes of Badge's variants, by prop and value. */
const badgeVariants = {
  variant: { solid: "wui-badge--solid", soft: "wui-badge--soft", outline: "wui-badge--outline" },
  color: {
    primary: "",
    destructive: "wui-badge--destructive",
    success: "wui-badge--success",
    warning: "wui-badge--warning",
  },
  size: { sm: "wui-badge--sm", md: "", lg: "wui-badge--lg" },
} as const;

export interface BadgeProps
  extends Omit<
    ComponentPropsWithoutRef<"span">,
    "asChild" | "children" | "color" | "size" | "variant"
  > {
  variant?: "solid" | "soft" | "outline";
  color?: "primary" | "destructive" | "success" | "warning";
  size?: "sm" | "md" | "lg";
  children?: ReactNode;
  /**
   * Render the single child element in place of this part's own element, with the part's props
   * merged onto it; what the part would render inside it is the child's own.
   */
  asChild?: boolean;
}

export const Badge = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLSpanElement, BadgeProps>(function Badge(
    {
      variant = "solid",
      color = "primary",
      size = "md",
      asChild = false,
      children,
      className,
      ...rest
    },
    ref,
  ) {
    const elementProps = {
      ...semanticPart("badge", "root", { variant, size }),
      ...rest,
      className: cn(
        "wui-badge",
        badgeVariants.variant[variant],
        badgeVariants.color[color],
        badgeVariants.size[size],
        className,
      ),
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
  { displayName: "Badge" },
);
