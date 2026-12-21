// Generated from packages/core/src/blueprint/components/timeline.ts by packages/react/scripts/generate.ts: change the blueprint, not this file.
// @generated 88946452ad0b78d1
"use client";
import { semanticPart } from "@weiui/core";
import { type ComponentPropsWithoutRef, forwardRef, type ReactNode } from "react";
import { Slot } from "../../headless/utils/slot";
import { cn } from "../../utils/cn";

/** Events in order, each a `TimelineItem`. */
export interface TimelineProps
  extends Omit<ComponentPropsWithoutRef<"ol">, "asChild" | "children" | "mode"> {
  /**
   * Where the content sits: after the dots (`default`, `left`), before them (`right`), or
   * alternating.
   */
  mode?: "default" | "alternate" | "left" | "right";
  /** TimelineItem parts representing chronological events. */
  children?: ReactNode;
  /**
   * Render the single child element in place of this part's own element, with the part's props
   * merged onto it; what the part would render inside it is the child's own.
   */
  asChild?: boolean;
}

/** Events in order, each a `TimelineItem`. */
export const Timeline = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLOListElement, TimelineProps>(function Timeline(
    { mode = "default", asChild = false, children, className, ...rest },
    ref,
  ) {
    const elementProps = {
      ...semanticPart("timeline", "root"),
      ...rest,
      "data-mode": mode,
      className: cn("wui-timeline", className),
    } as const;
    return asChild ? (
      <Slot ref={ref} {...elementProps}>
        {children}
      </Slot>
    ) : (
      <ol ref={ref} {...elementProps}>
        {children}
      </ol>
    );
  }),
  { displayName: "Timeline" },
);

/**
 * One event: its title, a description and a time (props or slots of those names); a `dot` slot
 * replaces the dot.
 */
export interface TimelineItemProps
  extends Omit<
    ComponentPropsWithoutRef<"li">,
    "children" | "color" | "description" | "dot" | "time" | "title"
  > {
  /** Its title; the `title` slot can stand in for it. */
  title?: string | ReactNode;
  /** Text under the title. */
  description?: string | ReactNode;
  /** When it happened. */
  time?: string | ReactNode;
  /** The colour of its dot. */
  color?: "default" | "primary" | "success" | "warning" | "destructive" | "info";
  /** The content of its `dot` slot. */
  dot?: ReactNode;
  /** Content describing the event at this point in the timeline. */
  children?: ReactNode;
}

/**
 * One event: its title, a description and a time (props or slots of those names); a `dot` slot
 * replaces the dot.
 */
export const TimelineItem = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLLIElement, TimelineItemProps>(function TimelineItem(
    { title, description, time, color = "default", dot, children, className, ...rest },
    ref,
  ) {
    return (
      <li
        ref={ref}
        {...rest}
        data-color={color === "destructive" ? "danger" : color}
        className={cn("wui-timeline-item", className)}
      >
        <div className="wui-timeline-item__indicator">
          {dot != null ? (
            <div className={cn("wui-timeline-item__dot", "wui-timeline-item__dot--custom")}>
              {dot}
            </div>
          ) : (
            <div className="wui-timeline-item__dot" />
          )}
          <div aria-hidden="true" className="wui-timeline-item__line" />
        </div>
        <div className="wui-timeline-item__content">
          <div className="wui-timeline-item__title">{title ?? title}</div>
          {description != null || description != null ? (
            <div className="wui-timeline-item__description">{description ?? description}</div>
          ) : null}
          {time != null || time != null ? (
            <div className="wui-timeline-item__time">{time ?? time}</div>
          ) : null}
          {children}
        </div>
      </li>
    );
  }),
  { displayName: "TimelineItem" },
);
