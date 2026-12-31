// Generated from packages/core/src/blueprint/components/heading.ts by packages/react/scripts/generate.ts: change the blueprint, not this file.
// @generated afaab3722d7a041a
import { atSize, atSizes, type HeadingAt, semanticPart } from "@weiui/core";
import { type ComponentPropsWithoutRef, forwardRef, type ReactNode } from "react";
import { cn } from "../../utils/cn";

/** A heading of a given level, `h1` to `h6`. */
export interface HeadingProps
  extends Omit<
    ComponentPropsWithoutRef<"h2">,
    "align" | "at" | "children" | "level" | "lines" | "size" | "wrap"
  > {
  /** Its level in the page's outline. */
  level?: 1 | 2 | 3 | 4 | 5 | 6;
  /**
   * The level it looks like, where its place in the outline asks for another size. Default: its
   * `level`. `display` is larger than any of them, for the first words of a page.
   */
  size?: 2 | 3 | 4 | 5 | "display";
  /**
   * Its props by the size of the room it stands in (the shell's content or pane, a dialog, a
   * drawer, or `data-wui-room`; the window outside them): `xs` from 400px, `sm` 640, `md` 768, `lg`
   * 1024, `xl` 1280, `2xl` 1536, `3xl` 2048. A size applies from its width up; what it leaves unset
   * comes from the next smaller one, then from the component's own props. It may set `size`.
   */
  at?: HeadingAt;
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
  /** Text or inline content of the heading. */
  children?: ReactNode;
}

/** A heading of a given level, `h1` to `h6`. */
export const Heading = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLHeadingElement, HeadingProps>(function Heading(
    { level = 2, size, at, lines, wrap, align, children, className, style, ...rest },
    ref,
  ) {
    const Tag = `h${level}` as const;
    const fontSizeStyle = atSize(at, size ?? level, "--wui-heading-size");
    const fontWeightStyle = atSize(at, size ?? level, "--wui-heading-weight");
    return (
      <Tag
        ref={ref}
        {...semanticPart("heading", "root")}
        {...rest}
        data-at={atSizes(at)}
        style={{
          ...style,
          ...(lines === undefined ? {} : { "--wui-lines": lines }),
          ...(fontSizeStyle === undefined ? {} : { fontSize: fontSizeStyle }),
          ...(fontWeightStyle === undefined ? {} : { fontWeight: fontWeightStyle }),
        }}
        className={cn(
          "wui-heading",
          !(size != null) && level !== undefined && `wui-heading--${level}`,
          size !== undefined && `wui-heading--${size}`,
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
  { displayName: "Heading" },
);
