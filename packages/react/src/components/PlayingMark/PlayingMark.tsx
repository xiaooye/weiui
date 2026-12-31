// Generated from packages/core/src/blueprint/components/playing-mark.ts by packages/react/scripts/generate.ts: change the blueprint, not this file.
// @generated 6cfdf62265a93ce0
import { semanticPart } from "@weiui/core";
import { type ComponentPropsWithoutRef, forwardRef, type ReactNode } from "react";
import { cn } from "../../utils/cn";

/**
 * Three bars that say this one plays, and stand while it is paused. A drawing alone: the item it
 * is on says so with its `current`.
 */
export interface PlayingMarkProps
  extends Omit<ComponentPropsWithoutRef<"span">, "children" | "paused"> {
  /** Whether it stands still. */
  paused?: boolean;
  /** This part has no default content slot; children are not rendered. */
  children?: ReactNode;
}

/**
 * Three bars that say this one plays, and stand while it is paused. A drawing alone: the item it
 * is on says so with its `current`.
 */
export const PlayingMark = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLSpanElement, PlayingMarkProps>(function PlayingMark(
    { paused = false, children, className, ...rest },
    ref,
  ) {
    return (
      <span
        ref={ref}
        {...semanticPart("playing-mark", "root")}
        {...rest}
        data-paused={paused ? "" : undefined}
        aria-hidden="true"
        className={cn("wui-playing-mark", className)}
      >
        <span />
        <span />
        <span />
      </span>
    );
  }),
  { displayName: "PlayingMark" },
);
