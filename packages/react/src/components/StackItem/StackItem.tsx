// Generated from packages/core/src/blueprint/components/stack-item.ts by packages/react/scripts/generate.ts: change the blueprint, not this file.
// @generated 9f8d154cb8555685
"use client";
import { semanticPart } from "@weiui/core";
import { type ComponentPropsWithoutRef, forwardRef, type ReactNode } from "react";
import { Slot } from "../../headless/utils/slot";
import { cn } from "../../utils/cn";

/** One item of a stack, with its own flex properties. */
export interface StackItemProps
  extends Omit<
    ComponentPropsWithoutRef<"div">,
    "alignSelf" | "asChild" | "basis" | "children" | "grow" | "shrink"
  > {
  /**
   * The share of the stack's free space it takes, CSS `flex-grow`: 0 or more (`1` beside items at 0
   * takes all of it). Unset: 0.
   */
  grow?: number;
  /**
   * How much it gives up when the stack has too little room, CSS `flex-shrink`: 0 or more (`0`
   * keeps its size). Unset: 1.
   */
  shrink?: number;
  /**
   * Its size on the main axis before growing or shrinking, CSS `flex-basis`: `auto` (its own size),
   * `content`, `max-content`, `min-content`, `fit-content`, or a step of the spacing scale
   * (`--wui-spacing-<step>`; `0` for none). Unset: `auto`.
   */
  basis?:
    | "auto"
    | "content"
    | "max-content"
    | "min-content"
    | "fit-content"
    | 0
    | 0.5
    | 1
    | 1.5
    | 2
    | 2.5
    | 3
    | 3.5
    | 4
    | 5
    | 6
    | 8
    | 10
    | 12
    | 16
    | 20
    | 24;
  /**
   * Where it sits on the cross axis, CSS `align-self`, over its stack's `alignItems`. Unset: `auto`
   * (the stack's).
   */
  alignSelf?:
    | "auto"
    | "normal"
    | "stretch"
    | "start"
    | "end"
    | "center"
    | "self-start"
    | "self-end"
    | "flex-start"
    | "flex-end"
    | "baseline"
    | "first baseline"
    | "last baseline";
  /** Content positioned as one item within the stack. */
  children?: ReactNode;
  /**
   * Render the single child element in place of this part's own element, with the part's props
   * merged onto it; what the part would render inside it is the child's own.
   */
  asChild?: boolean;
}

/** One item of a stack, with its own flex properties. */
export const StackItem = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLDivElement, StackItemProps>(function StackItem(
    { grow, shrink, basis, alignSelf, asChild = false, children, className, style, ...rest },
    ref,
  ) {
    const elementProps = {
      ...semanticPart("stack-item", "root"),
      ...rest,
      "data-basis": basis,
      "data-align-self": alignSelf,
      style: {
        ...style,
        ...(grow === undefined ? {} : { flexGrow: grow }),
        ...(shrink === undefined ? {} : { flexShrink: shrink }),
      },
      className: cn("wui-stack__item", className),
    } as const;
    return asChild ? (
      <Slot ref={ref} {...elementProps}>
        {children}
      </Slot>
    ) : (
      <div ref={ref} {...elementProps}>
        {children}
      </div>
    );
  }),
  { displayName: "StackItem" },
);
