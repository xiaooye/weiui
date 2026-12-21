// Generated from packages/core/src/blueprint/components/badge.ts by packages/react/scripts/generate.ts: change the blueprint, not this file.
// @generated bff6c2f8aa7886aa
"use client";
import { semanticPart } from "@weiui/core";
import { type ComponentPropsWithoutRef, forwardRef, type ReactNode } from "react";
import { Slot } from "../../headless/utils/slot";
import { useProvided } from "../../provider/config";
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
  /** @remarks Visual treatment of the badge: solid, soft or outlined. */
  variant?: "solid" | "soft" | "outline";
  /** @remarks Semantic color of the badge. */
  color?: "primary" | "destructive" | "success" | "warning";
  /** @remarks Badge height, padding and typography scale. */
  size?: "sm" | "md" | "lg";
  /** Short label or count displayed by the badge. */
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
      variant: suppliedVariant,
      color: suppliedColor,
      size: suppliedSize,
      asChild = false,
      children,
      className,
      ...rest
    },
    ref,
  ) {
    const configured = useProvided().defaults?.Badge;
    const variant =
      suppliedVariant === undefined ? (configured?.variant ?? "solid") : suppliedVariant;
    const color = suppliedColor === undefined ? (configured?.color ?? "primary") : suppliedColor;
    const size = suppliedSize === undefined ? (configured?.size ?? "md") : suppliedSize;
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
