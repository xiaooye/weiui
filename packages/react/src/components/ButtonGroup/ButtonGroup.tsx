// Generated from packages/core/src/blueprint/components/button-group.ts by packages/react/scripts/generate.ts: change the blueprint, not this file.
// @generated 2e23f3f5055704e7
"use client";
import { semanticPart } from "@weiui/core";
import { type ComponentPropsWithoutRef, createContext, forwardRef, type ReactNode } from "react";
import { Slot } from "../../headless/utils/slot";
import { cn } from "../../utils/cn";

/** What ButtonGroup gives the parts inside it. */
export const ButtonGroupContext = /* @__PURE__ */ createContext<{
  readonly size: "xs" | "sm" | "md" | "lg" | "xl" | "2xl" | "icon" | undefined;
} | null>(null);

/**
 * A row of buttons that belong together: an ARIA group, not a toolbar (no arrow keys). Its
 * buttons take its size while they have none of their own.
 */
export interface ButtonGroupProps
  extends Omit<
    ComponentPropsWithoutRef<"div">,
    "asChild" | "children" | "orientation" | "size" | "variant"
  > {
  /** Whether its buttons sit in a row or a column. */
  orientation?: "horizontal" | "vertical";
  /** `attached` joins the buttons; `spaced` keeps each one's corners, with a gap. */
  variant?: "attached" | "spaced";
  /** The size of each button that gives none of its own. */
  size?: "xs" | "sm" | "md" | "lg" | "xl" | "2xl" | "icon";
  /** Buttons arranged together and sharing the group's default size. */
  children?: ReactNode;
  /**
   * Render the single child element in place of this part's own element, with the part's props
   * merged onto it; what the part would render inside it is the child's own.
   */
  asChild?: boolean;
}

/**
 * A row of buttons that belong together: an ARIA group, not a toolbar (no arrow keys). Its
 * buttons take its size while they have none of their own.
 */
export const ButtonGroup = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLDivElement, ButtonGroupProps>(function ButtonGroup(
    {
      orientation = "horizontal",
      variant = "attached",
      size,
      asChild = false,
      children,
      className,
      ...rest
    },
    ref,
  ) {
    const elementProps = {
      ...semanticPart("button-group", "root"),
      role: "group",
      ...rest,
      "data-orientation": orientation,
      "data-variant": variant,
      className: cn(
        "wui-button-group",
        orientation === "vertical" && "wui-button-group--vertical",
        variant === "spaced" && "wui-button-group--spaced",
        className,
      ),
    } as const;
    return (
      <ButtonGroupContext.Provider value={{ size }}>
        {asChild ? (
          <Slot ref={ref} {...elementProps}>
            {children}
          </Slot>
        ) : (
          <div ref={ref} {...elementProps}>
            {children}
          </div>
        )}
      </ButtonGroupContext.Provider>
    );
  }),
  { displayName: "ButtonGroup" },
);
