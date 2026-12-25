// Generated from packages/core/src/blueprint/components/heading.ts by packages/react/scripts/generate.ts: change the blueprint, not this file.
// @generated 4344177b30aff209
import { semanticPart } from "@weiui/core";
import { type ComponentPropsWithoutRef, forwardRef, type ReactNode } from "react";
import { cn } from "../../utils/cn";

/** A heading of a given level, `h1` to `h6`. */
export interface HeadingProps
  extends Omit<ComponentPropsWithoutRef<"h2">, "children" | "level" | "lines" | "size"> {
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
  /** Text or inline content of the heading. */
  children?: ReactNode;
}

/** A heading of a given level, `h1` to `h6`. */
export const Heading = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLHeadingElement, HeadingProps>(function Heading(
    { level = 2, size, lines, children, className, style, ...rest },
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
          className,
        )}
      >
        {children}
      </Tag>
    );
  }),
  { displayName: "Heading" },
);
