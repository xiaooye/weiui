// Generated from packages/core/src/blueprint/components/text.ts by packages/react/scripts/generate.ts: change the blueprint, not this file.
// @generated e44966f0ae309530
import { semanticPart } from "@weiui/core";
import { type ComponentPropsWithoutRef, forwardRef, type ReactNode } from "react";
import { cn } from "../../utils/cn";

/** Body text in one of the type scale's sizes and colours. */
export interface TextProps
  extends Omit<ComponentPropsWithoutRef<"p">, "as" | "children" | "color" | "size" | "weight"> {
  /** Its size on the type scale. */
  size?: "xs" | "sm" | "base" | "lg" | "xl";
  /** Its colour token. */
  color?: "foreground" | "muted" | "primary" | "destructive" | "success";
  /** Its weight. */
  weight?: "regular" | "medium" | "semibold" | "bold";
  /** The element it is. */
  as?: "p" | "span" | "div";
  /** Text and inline content rendered using the selected typography. */
  children?: ReactNode;
}

/** Body text in one of the type scale's sizes and colours. */
export const Text = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLParagraphElement, TextProps>(function Text(
    { size = "base", color = "foreground", weight, as = "p", children, className, ...rest },
    ref,
  ) {
    const Tag = `${as}` as const;
    return (
      <Tag
        ref={ref}
        {...semanticPart("text", "root")}
        {...rest}
        className={cn(
          "wui-text",
          size !== undefined && `wui-text--${size}`,
          weight !== undefined && `wui-text--weight-${weight}`,
          !(color === "foreground") && color !== undefined && `wui-text--${color}`,
          className,
        )}
      >
        {children}
      </Tag>
    );
  }),
  { displayName: "Text" },
);
