"use client";
import type { ReasoningController } from "@weiui/core/ai";
import { createContext, type HTMLAttributes, type ReactNode, useContext } from "react";
import { requireRoot } from "../../../../headless/utils/diagnostics";
import { domProps } from "../../../../headless/utils/dom-props";
import { type UseReasoningOptions, useReasoning } from "./use-reasoning";

interface ReasoningContextValue {
  controller: ReasoningController;
}

const ReasoningContext = createContext<ReasoningContextValue | null>(null);

function useReasoningContext(part: string): ReasoningController {
  return requireRoot(useContext(ReasoningContext), "Reasoning", part).controller;
}

export interface ReasoningProps extends UseReasoningOptions, HTMLAttributes<HTMLDivElement> {
  children?: ReactNode;
}

/**
 * The model's thinking, collapsed by default. Put a StreamingText with `announce="off"` in its
 * content: reasoning is never announced.
 */
export function Reasoning({
  id,
  streaming,
  startedAt,
  duration,
  redacted,
  open,
  defaultOpen,
  onOpenChange,
  children,
  ...props
}: ReasoningProps) {
  const controller = useReasoning({
    id,
    streaming,
    startedAt,
    duration,
    redacted,
    open,
    defaultOpen,
    onOpenChange,
  });
  return (
    <ReasoningContext.Provider value={{ controller }}>
      <div {...domProps(controller.getRootProps(), props)}>{children}</div>
    </ReasoningContext.Provider>
  );
}

export interface ReasoningTriggerProps extends HTMLAttributes<HTMLButtonElement> {}

/** Named "Thinking" while it streams, "Thought for 12 seconds" once done; the ticking count is for the eye. */
export function ReasoningTrigger(props: ReasoningTriggerProps) {
  const controller = useReasoningContext("ReasoningTrigger");
  const elapsed = controller.getElapsedText();
  return (
    <button {...domProps(controller.getTriggerProps(), props)}>
      {controller.getLabel()}
      {elapsed === "" ? null : (
        <>
          {" "}
          <span {...domProps(controller.getElapsedProps())}>{elapsed}</span>
        </>
      )}
    </button>
  );
}

export interface ReasoningContentProps extends HTMLAttributes<HTMLDivElement> {
  children?: ReactNode;
}

/** The reasoning, rendered only while open; busy while it streams. */
export function ReasoningContent({ children, ...props }: ReasoningContentProps) {
  const controller = useReasoningContext("ReasoningContent");
  if (!controller.isOpen()) return null;
  const redacted = controller.getRedactedProps();
  return (
    <div {...domProps(controller.getContentProps(), props)}>
      {children}
      {redacted.attributes?.hidden ? null : (
        <p {...domProps(redacted)}>{controller.getRedactedText()}</p>
      )}
    </div>
  );
}
