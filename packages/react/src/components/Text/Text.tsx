// Generated from packages/core/src/blueprint/components/text.ts by packages/react/scripts/generate.ts: change the blueprint, not this file.
// @generated df6120938ab486ce
import { semanticPart } from "@weiui/core";
import { type ComponentPropsWithoutRef, forwardRef, type ReactNode } from "react";
import { cn } from "../../utils/cn";

/** Body text in one of the type scale's sizes and colours. */
export interface TextProps
  extends Omit<
    ComponentPropsWithoutRef<"p">,
    "as" | "children" | "color" | "focus" | "leading" | "lines" | "numeric" | "size" | "weight"
  > {
  /** Its size on the type scale. */
  size?: "xs" | "sm" | "base" | "lg" | "xl" | "2xl" | "4xl";
  /** Its colour token. */
  color?: "foreground" | "muted" | "primary" | "destructive" | "success" | "warning";
  /** Its weight. */
  weight?: "regular" | "medium" | "semibold" | "bold";
  /** The height of its lines. Unset: `normal`. */
  leading?: "tight" | "normal" | "relaxed" | "loose";
  /** Figures of one width, so that a time or a count that changes does not move what is beside it. */
  numeric?: boolean;
  /**
   * The most lines it shows. What does not fit ends in an ellipsis; a screen reader, a search of
   * the page and a copy still have all of it.
   */
  lines?: number;
  /**
   * For a line among others that take turns (a song's lyrics): `false` draws it faint and at three
   * quarters of its size, `true` brings it back, and it takes the room of its full size either way.
   * Left out, it is an ordinary text.
   */
  focus?: boolean;
  /** The element it is. */
  as?: "p" | "span" | "div";
  /** Text and inline content rendered using the selected typography. */
  children?: ReactNode;
}

/** Body text in one of the type scale's sizes and colours. */
export const Text = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLParagraphElement, TextProps>(function Text(
    {
      size = "base",
      color = "foreground",
      weight,
      leading,
      numeric = false,
      lines,
      focus,
      as = "p",
      children,
      className,
      style,
      ...rest
    },
    ref,
  ) {
    const Tag = `${as}` as const;
    return (
      <Tag
        ref={ref}
        {...semanticPart("text", "root")}
        {...rest}
        style={{ ...style, ...(lines === undefined ? {} : { "--wui-lines": lines }) }}
        className={cn(
          "wui-text",
          size !== undefined && `wui-text--${size}`,
          weight !== undefined && `wui-text--weight-${weight}`,
          !(color === "foreground") && color !== undefined && `wui-text--${color}`,
          leading !== undefined && `wui-text--leading-${leading}`,
          numeric && "wui-text--numeric",
          focus != null && "wui-text--turn",
          focus === false && "wui-text--waiting",
          lines != null && "wui-lines",
          className,
        )}
      >
        {children}
      </Tag>
    );
  }),
  { displayName: "Text" },
);
