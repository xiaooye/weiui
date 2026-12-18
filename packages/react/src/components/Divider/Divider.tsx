// Generated from packages/core/src/blueprint/components/divider.ts by packages/react/scripts/generate.ts: change the blueprint, not this file.
// @generated d14b3ca9be7e755e
import { semanticPart } from "@weiui/core";
import { type ComponentPropsWithoutRef, forwardRef, type ReactNode } from "react";
import { cn } from "../../utils/cn";

/** A rule between two pieces of content. */
export interface DividerProps
  extends Omit<ComponentPropsWithoutRef<"hr">, "children" | "orientation"> {
  /** The axis it is drawn along. */
  orientation?: "horizontal" | "vertical";
  children?: ReactNode;
}

/** A rule between two pieces of content. */
export const Divider = /* @__PURE__ */ Object.assign(
  forwardRef<HTMLHRElement, DividerProps>(function Divider(
    { orientation = "horizontal", children, className, ...rest },
    ref,
  ) {
    return (
      <hr
        ref={ref}
        {...semanticPart("divider", "root")}
        {...rest}
        aria-orientation={orientation}
        className={cn(
          "wui-divider",
          orientation === "vertical" && "wui-divider--vertical",
          className,
        )}
      />
    );
  }),
  { displayName: "Divider" },
);
