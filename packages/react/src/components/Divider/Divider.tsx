// Generated from packages/core/src/blueprint/components/divider.ts by packages/react/scripts/generate.ts: change the blueprint, not this file.
// @generated 7bf319b92b210072
import { semanticPart } from "@weiui/core";
import { type ComponentPropsWithoutRef, forwardRef, type ReactNode } from "react";
import { cn } from "../../utils/cn";

/** A rule between two pieces of content. */
export interface DividerProps
  extends Omit<ComponentPropsWithoutRef<"hr">, "children" | "orientation"> {
  /** The axis it is drawn along. */
  orientation?: "horizontal" | "vertical";
  /** This part has no default content slot; children are not rendered. */
  children?: ReactNode;
}

/** A rule between two pieces of content. */
export const Divider = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLHRElement, DividerProps>(function Divider(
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
