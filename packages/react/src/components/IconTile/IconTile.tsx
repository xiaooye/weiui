// Generated from packages/core/src/blueprint/components/icon-tile.ts by packages/react/scripts/generate.ts: change the blueprint, not this file.
// @generated 255ad708409b70f9
"use client";
import { semanticPart } from "@weiui/core";
import { type ComponentPropsWithoutRef, forwardRef, type ReactNode } from "react";
import { Slot } from "../../headless/utils/slot";
import { useProvided } from "../../provider/config";
import { cn } from "../../utils/cn";

/** The classes of IconTile's variants, by prop and value. */
const iconTileVariants = {
  size: { sm: "wui-icon-tile--sm", md: "", lg: "wui-icon-tile--lg" },
  shape: { box: "", round: "wui-icon-tile--round" },
  variant: { solid: "", soft: "wui-icon-tile--soft" },
} as const;

/** An icon on a small ground of its color: the sign of a service, or of a group of settings. */
export interface IconTileProps
  extends Omit<
    ComponentPropsWithoutRef<"span">,
    "asChild" | "children" | "color" | "shape" | "size" | "variant"
  > {
  /** The color of its ground, any CSS color. Default: the theme's accent. */
  color?: string;
  /** @remarks 18, 38 or 48 pixels. */
  size?: "sm" | "md" | "lg";
  /** @remarks `round` is a circle, for a sign that says how something is. */
  shape?: "box" | "round";
  /** @remarks `soft` is as quiet as a control, and only the icon has the color. */
  variant?: "solid" | "soft";
  /** The icon. */
  children?: ReactNode;
  /**
   * Render the single child element in place of this part's own element, with the part's props
   * merged onto it; what the part would render inside it is the child's own.
   */
  asChild?: boolean;
}

/** An icon on a small ground of its color: the sign of a service, or of a group of settings. */
export const IconTile = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLSpanElement, IconTileProps>(function IconTile(
    {
      color,
      size: suppliedSize,
      shape: suppliedShape,
      variant: suppliedVariant,
      asChild = false,
      children,
      className,
      style,
      ...rest
    },
    ref,
  ) {
    const configured = useProvided().defaults?.IconTile;
    const size = suppliedSize === undefined ? (configured?.size ?? "md") : suppliedSize;
    const shape = suppliedShape === undefined ? (configured?.shape ?? "box") : suppliedShape;
    const variant =
      suppliedVariant === undefined ? (configured?.variant ?? "solid") : suppliedVariant;
    const elementProps = {
      ...semanticPart("icon-tile", "root"),
      "aria-hidden": "true",
      ...rest,
      style: { ...style, ...(color === undefined ? {} : { "--wui-icon-tile-color": color }) },
      className: cn(
        "wui-icon-tile",
        iconTileVariants.size[size],
        iconTileVariants.shape[shape],
        iconTileVariants.variant[variant],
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
  { displayName: "IconTile" },
);
