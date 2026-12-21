// Generated from packages/core/src/blueprint/components/heading.ts by packages/react/scripts/generate.ts: change the blueprint, not this file.
// @generated 0110ce020a10abc8
import { semanticPart } from "@weiui/core";
import { type ComponentPropsWithoutRef, forwardRef, type ReactNode } from "react";
import { cn } from "../../utils/cn";

/** A heading of a given level, `h1` to `h6`. */
export interface HeadingProps extends Omit<ComponentPropsWithoutRef<"h2">, "children" | "level"> {
  /** Its level in the page's outline. */
  level?: 1 | 2 | 3 | 4 | 5 | 6;
  /** Text or inline content of the heading. */
  children?: ReactNode;
}

/** A heading of a given level, `h1` to `h6`. */
export const Heading = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLHeadingElement, HeadingProps>(function Heading(
    { level = 2, children, className, ...rest },
    ref,
  ) {
    const Tag = `h${level}` as const;
    return (
      <Tag
        ref={ref}
        {...semanticPart("heading", "root")}
        {...rest}
        className={cn("wui-heading", level !== undefined && `wui-heading--${level}`, className)}
      >
        {children}
      </Tag>
    );
  }),
  { displayName: "Heading" },
);
