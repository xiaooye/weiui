// Generated from packages/core/src/blueprint/components/spacer.ts by packages/react/scripts/generate.ts: change the blueprint, not this file.
// @generated 671b07b3279751e0
import { semanticPart } from "@weiui/core";
import { type ComponentPropsWithoutRef, forwardRef, type ReactNode } from "react";
import { cn } from "../../utils/cn";

/** Takes up the free space in a row or column. */
export interface SpacerProps extends Omit<ComponentPropsWithoutRef<"div">, "children"> {
  /** This part has no default content slot; children are not rendered. */
  children?: ReactNode;
}

/** Takes up the free space in a row or column. */
export const Spacer = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLDivElement, SpacerProps>(function Spacer(
    { children, className, ...rest },
    ref,
  ) {
    return (
      <div
        ref={ref}
        {...semanticPart("spacer", "root")}
        {...rest}
        aria-hidden="true"
        className={cn("wui-spacer", className)}
      />
    );
  }),
  { displayName: "Spacer" },
);
