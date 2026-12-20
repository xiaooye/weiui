// Generated from packages/core/src/blueprint/components/ai/reasoning.ts by packages/react/scripts/generate.ts: change the blueprint, not this file.
// @generated 2ad3a667c4e93a92
"use client";
import type { ReasoningController } from "@weiui/core/ai";
import {
  type ComponentPropsWithoutRef,
  createContext,
  forwardRef,
  type ReactNode,
  useContext,
} from "react";
import { useReasoning } from "../../../ai/headless/activity/Reasoning/use-reasoning";
import { useAccessibleNameRef } from "../../../headless/hooks/use-diagnostics";
import { requireRoot } from "../../../headless/utils/diagnostics";
import { domProps } from "../../../headless/utils/dom-props";
import { Slot } from "../../../headless/utils/slot";

/** What Reasoning gives its parts: a new object each render, so that each reads the controller afresh. */
const ReasoningContext = /* @__PURE__ */ createContext<{
  readonly controller: ReasoningController;
} | null>(null);

export interface ReasoningProps
  extends Omit<
    ComponentPropsWithoutRef<"div">,
    | "asChild"
    | "children"
    | "defaultOpen"
    | "duration"
    | "onOpenChange"
    | "open"
    | "redacted"
    | "startedAt"
    | "streaming"
  > {
  /** Whether the model is still thinking. */
  streaming?: boolean;
  /** When it started, in epoch milliseconds: the elapsed count starts there. */
  startedAt?: number;
  /** How long it took, in milliseconds, once known (`ReasoningPart.durationMs`). */
  duration?: number;
  /** Whether the provider withheld some of it. */
  redacted?: boolean;
  /**
   * The owner's open, while it holds one: shown as given, and changes are only reported. With
   * `onOpenChange`, the owner holds it.
   */
  open?: boolean;
  /** The open at first, while it holds its own state. */
  defaultOpen?: boolean;
  /** Called with the open an interaction asks for. */
  onOpenChange?: (open: boolean) => void;
  /** Reasoning trigger and content parts. */
  children?: ReactNode;
  /**
   * Render the single child element in place of this part's own element, with the part's props
   * merged onto it; what the part would render inside it is the child's own.
   */
  asChild?: boolean;
}

export const Reasoning = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLDivElement, ReasoningProps>(function Reasoning(
    {
      streaming = false,
      startedAt,
      duration,
      redacted = false,
      open,
      defaultOpen = false,
      onOpenChange,
      asChild = false,
      children,
      className,
      ...rest
    },
    ref,
  ) {
    const controller = useReasoning({
      id: rest.id,
      streaming,
      startedAt,
      duration,
      redacted,
      open,
      defaultOpen,
      onOpenChange,
    });
    const elementProps = {
      ...domProps<ComponentPropsWithoutRef<"div">>(controller.getRootProps(), rest),
      className,
    } as const;
    return (
      <ReasoningContext.Provider value={{ controller }}>
        {asChild ? (
          <Slot ref={ref} {...elementProps}>
            {children}
          </Slot>
        ) : (
          <div ref={ref} {...elementProps}>
            {children}
          </div>
        )}
      </ReasoningContext.Provider>
    );
  }),
  { displayName: "Reasoning" },
);

/**
 * Named "Thinking" while it streams, "Thought for 12 seconds" once done; the ticking count is for
 * the eye.
 */
export interface ReasoningTriggerProps
  extends Omit<ComponentPropsWithoutRef<"button">, "children"> {
  /** This part has no default content slot; children are not rendered. */
  children?: ReactNode;
}

/**
 * Named "Thinking" while it streams, "Thought for 12 seconds" once done; the ticking count is for
 * the eye.
 */
export const ReasoningTrigger = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLButtonElement, ReasoningTriggerProps>(function ReasoningTrigger(
    { children, className, ...rest },
    ref,
  ) {
    const root = requireRoot(useContext(ReasoningContext), "Reasoning", "ReasoningTrigger");
    const controller = root.controller;
    const nameRef = useAccessibleNameRef<HTMLButtonElement>("ReasoningTrigger", false, ref);
    return (
      <button
        ref={nameRef}
        {...domProps<ComponentPropsWithoutRef<"button">>(controller.getTriggerProps(), rest)}
        className={className}
      >
        {controller.getLabel()}
        {!(controller.getElapsedText() === "") ? (
          <>
            {" "}
            <span {...domProps<ComponentPropsWithoutRef<"span">>(controller.getElapsedProps())}>
              {controller.getElapsedText()}
            </span>
          </>
        ) : null}
      </button>
    );
  }),
  { displayName: "ReasoningTrigger" },
);

/** The reasoning, rendered only while open; busy while it streams. */
export interface ReasoningContentProps extends Omit<ComponentPropsWithoutRef<"div">, "children"> {
  /** Reasoning details displayed when the panel is expanded. */
  children?: ReactNode;
}

/** The reasoning, rendered only while open; busy while it streams. */
export const ReasoningContent = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLDivElement, ReasoningContentProps>(function ReasoningContent(
    { children, className, ...rest },
    ref,
  ) {
    const root = requireRoot(useContext(ReasoningContext), "Reasoning", "ReasoningContent");
    const controller = root.controller;
    if (!controller.isOpen()) return null;
    return (
      <div
        ref={ref}
        {...domProps<ComponentPropsWithoutRef<"div">>(controller.getContentProps(), rest)}
        className={className}
      >
        {children}
        {!controller.getRedactedProps()?.attributes?.hidden ? (
          <p {...domProps<ComponentPropsWithoutRef<"p">>(controller.getRedactedProps())}>
            {controller.getRedactedText()}
          </p>
        ) : null}
      </div>
    );
  }),
  { displayName: "ReasoningContent" },
);
