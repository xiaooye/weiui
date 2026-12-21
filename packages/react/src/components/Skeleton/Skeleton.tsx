// Generated from packages/core/src/blueprint/components/skeleton.ts by packages/react/scripts/generate.ts: change the blueprint, not this file.
// @generated 1730e509edac9845
import { cssLength, semanticPart } from "@weiui/core";
import { type ComponentPropsWithoutRef, Fragment, forwardRef, type ReactNode } from "react";
import { cn } from "../../utils/cn";

/**
 * Where content is still loading: one block, or `count` of them; its content once `visible` is
 * off.
 */
export interface SkeletonProps
  extends Omit<
    ComponentPropsWithoutRef<"div">,
    "children" | "count" | "height" | "variant" | "visible" | "width"
  > {
  /** Its shape. */
  variant?: "text" | "circle" | "rect";
  /** Shown while on; the content stands in its place once it is off. */
  visible?: boolean;
  /** Its inline size: any CSS length, or a number of pixels. */
  width?: string | number;
  /** Its block size: any CSS length, or a number of pixels. */
  height?: string | number;
  /** How many blocks, one above another. */
  count?: number;
  /** Content displayed in place of the skeleton once visible is false. */
  children?: ReactNode;
}

/**
 * Where content is still loading: one block, or `count` of them; its content once `visible` is
 * off.
 */
export const Skeleton = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLDivElement, SkeletonProps>(function Skeleton(
    {
      variant = "rect",
      visible = true,
      width,
      height,
      count = 1,
      children,
      className,
      style,
      ...rest
    },
    ref,
  ) {
    const inlineSizeStyle = cssLength(width);
    const blockSizeStyle = cssLength(height);
    return !visible
      ? children
      : Array.from({ length: count }, (_, at) => at + 1).map((line) => (
          <Fragment key={line}>
            <div
              ref={ref}
              {...semanticPart("skeleton", "root")}
              {...rest}
              aria-hidden="true"
              style={{
                ...style,
                ...(inlineSizeStyle === undefined ? {} : { inlineSize: inlineSizeStyle }),
                ...(blockSizeStyle === undefined ? {} : { blockSize: blockSizeStyle }),
              }}
              className={cn(
                "wui-skeleton",
                variant === "text" && "wui-skeleton--text",
                variant === "circle" && "wui-skeleton--circle",
                className,
              )}
            />
          </Fragment>
        ));
  }),
  { displayName: "Skeleton" },
);
