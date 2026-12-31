// Generated from packages/core/src/blueprint/components/heading.ts by packages/react/scripts/generate.ts: change the blueprint, not this file.
// @generated 03bfd90267754fac
import { semanticPart } from "@weiui/core";
import { type ComponentPropsWithoutRef, forwardRef, type ReactNode } from "react";
import { cn } from "../../utils/cn";

/** A heading of a given level, `h1` to `h6`. */
export interface HeadingProps
  extends Omit<
    ComponentPropsWithoutRef<"h2">,
    "align" | "children" | "level" | "lines" | "size" | "wrap"
  > {
  /** Its level in the page's outline. */
  level?: 1 | 2 | 3 | 4 | 5 | 6;
  /**
   * The level it looks like, where its place in the outline asks for another size. Default: its
   * `level`. `display` is larger than any of them, for the first words of a page.
   */
  size?: 2 | 3 | 4 | 5 | "display";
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
    { level = 2, size, lines, wrap, align, children, className, style, ...rest },
    ref,
  ) {
    const Tag = `h${level}` as const;
    return (
      <Tag
        ref={ref}
        {...semanticPart("heading", "root")}
        {...rest}
        style={{ ...style, ...(lines === undefined ? {} : { "--wui-lines": lines }) }}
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
