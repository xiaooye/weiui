// Generated from packages/core/src/blueprint/components/empty-state.ts by packages/react/scripts/generate.ts: change the blueprint, not this file.
// @generated 3a7a3ffb67a0d9c5
import { semanticPart } from "@weiui/core";
import { type ComponentPropsWithoutRef, forwardRef, type ReactNode } from "react";
import { cn } from "../../utils/cn";

/**
 * What a view shows while it has nothing in it: a title, a description, and what to do next (the
 * `action` slot); an `icon` and an `illustration` slot above.
 */
export interface EmptyStateProps
  extends Omit<
    ComponentPropsWithoutRef<"div">,
    | "action"
    | "children"
    | "description"
    | "icon"
    | "illustration"
    | "orientation"
    | "size"
    | "title"
  > {
  /** Its heading. */
  title: string;
  /** Text under the title. */
  description?: string;
  /** Its scale. */
  size?: "sm" | "md" | "lg";
  /** Whether the pieces stack or sit side by side. */
  orientation?: "vertical" | "horizontal";
  /** The content of its `illustration` slot. */
  illustration?: ReactNode;
  /** The content of its `icon` slot. */
  icon?: ReactNode;
  /** The content of its `action` slot. */
  action?: ReactNode;
  /** This part has no default content slot; children are not rendered. */
  children?: ReactNode;
}

/**
 * What a view shows while it has nothing in it: a title, a description, and what to do next (the
 * `action` slot); an `icon` and an `illustration` slot above.
 */
export const EmptyState = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLDivElement, EmptyStateProps>(function EmptyState(
    {
      title,
      description,
      size = "md",
      orientation = "vertical",
      illustration,
      icon,
      action,
      children,
      className,
      ...rest
    },
    ref,
  ) {
    return (
      <div
        ref={ref}
        {...semanticPart("empty-state", "root")}
        {...rest}
        className={cn(
          "wui-empty-state",
          !(size === "md") && size !== undefined && `wui-empty-state--${size}`,
          orientation === "horizontal" && "wui-empty-state--horizontal",
          className,
        )}
      >
        {illustration != null ? (
          <div className="wui-empty-state__illustration">{illustration}</div>
        ) : null}
        {icon != null ? <div className="wui-empty-state__icon">{icon}</div> : null}
        <div className="wui-empty-state__body">
          <h3 className="wui-empty-state__title">{title}</h3>
          {description != null ? (
            <p className="wui-empty-state__description">{description}</p>
          ) : null}
          {action != null ? <div className="wui-empty-state__action">{action}</div> : null}
        </div>
      </div>
    );
  }),
  { displayName: "EmptyState" },
);
