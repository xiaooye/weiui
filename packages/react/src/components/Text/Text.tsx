// Generated from packages/core/src/blueprint/components/text.ts by packages/react/scripts/generate.ts: change the blueprint, not this file.
// @generated 69c2a1359a7d443e
import { semanticPart, spacingInset } from "@weiui/core";
import { type ComponentPropsWithoutRef, forwardRef, type ReactNode } from "react";
import { cn } from "../../utils/cn";

/** Body text in one of the type scale's sizes and colours. */
export interface TextProps
  extends Omit<
    ComponentPropsWithoutRef<"p">,
    | "align"
    | "as"
    | "children"
    | "color"
    | "focus"
    | "leading"
    | "lines"
    | "numeric"
    | "padding"
    | "size"
    | "strike"
    | "weight"
    | "wrap"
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
   * A line through it, for what no longer holds (an old price, a thing done). It is drawn, not read
   * out: say it in words too.
   */
  strike?: boolean;
  /**
   * The room between its edges and what it holds, on every side: a step of the spacing scale
   * (`--wui-spacing-<step>`). Unset: its own.
   */
  padding?: 0 | 0.5 | 1 | 1.5 | 2 | 2.5 | 3 | 3.5 | 4 | 5 | 6 | 8 | 10 | 12 | 16 | 20 | 24;
  /**
   * The most lines it shows. What does not fit ends in an ellipsis; a screen reader, a search of
   * the page and a copy still have all of it.
   */
  lines?: number;
  /**
   * How it breaks: `anywhere` also inside a word that is too long for the line (an address, a file
   * name); `pre-wrap` keeps its own line breaks and spaces. Unset: between words.
   */
  wrap?: "anywhere" | "pre-wrap";
  /** The side its lines are set on, in the direction of the text. */
  align?: "start" | "center" | "end";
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
      strike = false,
      padding,
      lines,
      wrap,
      align,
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
    const paddingStyle = spacingInset(padding);
    return (
      <Tag
        ref={ref}
        {...semanticPart("text", "root")}
        {...rest}
        style={{
          ...style,
          ...(lines === undefined ? {} : { "--wui-lines": lines }),
          ...(paddingStyle === undefined ? {} : { padding: paddingStyle }),
        }}
        className={cn(
          "wui-text",
          size !== undefined && `wui-text--${size}`,
          weight !== undefined && `wui-text--weight-${weight}`,
          !(color === "foreground") && color !== undefined && `wui-text--${color}`,
          leading !== undefined && `wui-text--leading-${leading}`,
          numeric && "wui-text--numeric",
          strike && "wui-text--strike",
          focus != null && "wui-text--turn",
          focus === false && "wui-text--waiting",
          lines != null && "wui-lines",
          wrap === "anywhere" && "wui-wrap-anywhere",
          wrap === "pre-wrap" && "wui-wrap-pre",
          align === "start" && "wui-text-start",
          align === "center" && "wui-text-center",
          align === "end" && "wui-text-end",
          className,
        )}
      >
        {children}
      </Tag>
    );
  }),
  { displayName: "Text" },
);
