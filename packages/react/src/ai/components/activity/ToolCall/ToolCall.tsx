"use client";
import type { ReactNode } from "react";
import {
  ToolCallApproval,
  ToolCallContent,
  ToolCall as ToolCallRoot,
  type ToolCallProps as ToolCallRootProps,
  ToolCallTrigger,
} from "../../../headless/activity/ToolCall";

export interface ToolCallProps extends ToolCallRootProps {
  /** The consumer's `Confirmation`, shown while the call awaits approval (default anatomy only). */
  approval?: ReactNode;
}

/**
 * One tool invocation, styled by ai.css. Without children it renders its whole anatomy — trigger,
 * input and output, the approval slot; with children, the parts given.
 */
export function ToolCall({ approval, children, ...props }: ToolCallProps) {
  return (
    <ToolCallRoot {...props}>
      {children ?? (
        <>
          <ToolCallTrigger />
          <ToolCallContent />
          {approval === undefined ? null : <ToolCallApproval>{approval}</ToolCallApproval>}
        </>
      )}
    </ToolCallRoot>
  );
}
