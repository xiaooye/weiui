// Generated from packages/core/src/blueprint/components/stack-item.ts by packages/react/scripts/generate.ts: change the blueprint, not this file.
// @generated be628a5c4fbb60f1
"use client";
import {
  atBasis,
  atNumber,
  atSizes,
  atValue,
  type StackItemAt,
  type StackItemBasis,
  semanticPart,
} from "@weiui/core";
import { type ComponentPropsWithoutRef, forwardRef, type ReactNode } from "react";
import { Slot } from "../../headless/utils/slot";
import { cn } from "../../utils/cn";

/** One item of a stack, with its own flex properties. */
export interface StackItemProps
  extends Omit<
    ComponentPropsWithoutRef<"div">,
    "alignSelf" | "asChild" | "at" | "basis" | "children" | "grow" | "shrink"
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
   * `content`, `max-content`, `min-content`, `fit-content`, a step of the spacing scale
   * (`--wui-spacing-<step>`; `0` for none), or any CSS size (`20rem`). Unset: `auto`.
   */
  basis?: StackItemBasis;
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
  /**
   * Its props by the size of the room it stands in (the shell's content or pane, a dialog, a
   * drawer, or `data-wui-room`; the window outside them): `xs` from 400px, `sm` 640, `md` 768, `lg`
   * 1024, `xl` 1280, `2xl` 1536, `3xl` 2048. A size applies from its width up; what it leaves unset
   * comes from the next smaller one, then from the component's own props. It may set all of its
   * props.
   */
  at?: StackItemAt;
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
    { grow, shrink, basis, alignSelf, at, asChild = false, children, className, style, ...rest },
    ref,
  ) {
    const flexGrowStyle = atNumber(at, "grow", grow, "0");
    const flexShrinkStyle = atNumber(at, "shrink", shrink, "1");
    const flexBasisStyle = atBasis(at, basis);
    const alignSelfStyle = atValue(at, "alignSelf", alignSelf, "auto");
    const elementProps = {
      ...semanticPart("stack-item", "root"),
      ...rest,
      "data-at": atSizes(at),
      "data-basis": basis,
      "data-align-self": alignSelf,
      style: {
        ...style,
        ...(flexGrowStyle === undefined ? {} : { flexGrow: flexGrowStyle }),
        ...(flexShrinkStyle === undefined ? {} : { flexShrink: flexShrinkStyle }),
        ...(flexBasisStyle === undefined ? {} : { flexBasis: flexBasisStyle }),
        ...(alignSelfStyle === undefined ? {} : { alignSelf: alignSelfStyle }),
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
