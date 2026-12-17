"use client";
import type { ToolCallController } from "@weiui/core/ai";
import { createContext, type HTMLAttributes, type ReactNode, useContext } from "react";
import { requireRoot } from "../../../../headless/utils/diagnostics";
import { domProps } from "../../../../headless/utils/dom-props";
import { type UseToolCallOptions, useToolCall } from "./use-tool-call";

/** A new object on every render of the root, so every part renders again and reads afresh. */
interface ToolCallContextValue {
  controller: ToolCallController;
}

const ToolCallContext = createContext<ToolCallContextValue | null>(null);

function useToolCallContext(part: string): ToolCallController {
  return requireRoot(useContext(ToolCallContext), "ToolCall", part).controller;
}

export interface ToolCallProps
  extends UseToolCallOptions,
    Omit<HTMLAttributes<HTMLDivElement>, "title" | "onError"> {
  children?: ReactNode;
}

/**
 * One tool invocation: a `group` named by its trigger. Input and output are untrusted and always
 * render as text; the approval slot (`ToolCallApproval`) stays visible while the call is collapsed.
 */
export function ToolCall({
  id,
  name,
  title,
  status,
  input,
  inputSummary,
  output,
  error,
  open,
  defaultOpen,
  onOpenChange,
  maxChars,
  formatValue,
  children,
  ...props
}: ToolCallProps) {
  const controller = useToolCall({
    id,
    name,
    title,
    status,
    input,
    inputSummary,
    output,
    error,
    open,
    defaultOpen,
    onOpenChange,
    maxChars,
    formatValue,
  });
  return (
    <ToolCallContext.Provider value={{ controller }}>
      <div {...domProps(controller.getRootProps(), props)}>{children}</div>
    </ToolCallContext.Provider>
  );
}

export interface ToolCallTriggerProps extends HTMLAttributes<HTMLButtonElement> {
  /** Replaces the name, summary and status the trigger shows (and is named by). */
  children?: ReactNode;
}

/** The disclosure button: its name says the tool, its summary and its status. */
export function ToolCallTrigger({ children, ...props }: ToolCallTriggerProps) {
  const controller = useToolCallContext("ToolCallTrigger");
  const summary = controller.getSummary();
  return (
    <button {...domProps(controller.getTriggerProps(), props)}>
      {children ?? (
        <>
          <span {...domProps(controller.getNameProps())}>{controller.getName()}</span>
          {summary === "" ? null : (
            <>
              {" "}
              <span {...domProps(controller.getSummaryProps())}>{summary}</span>
            </>
          )}{" "}
          <ToolCallStatus />
        </>
      )}
    </button>
  );
}

export interface ToolCallStatusProps extends HTMLAttributes<HTMLSpanElement> {}

/** The status in words, with an icon for the eye only. */
export function ToolCallStatus(props: ToolCallStatusProps) {
  const controller = useToolCallContext("ToolCallStatus");
  return (
    <span {...domProps(controller.getStatusProps(), props)}>
      <span {...domProps(controller.getStatusIconProps())} />
      {controller.getStatusText()}
    </span>
  );
}

export interface ToolCallContentProps extends HTMLAttributes<HTMLDivElement> {
  /** @default the input, then the output */
  children?: ReactNode;
}

/**
 * Input and output, rendered only while open. After them, when either was shortened, a note and
 * "Show all".
 */
export function ToolCallContent({ children, ...props }: ToolCallContentProps) {
  const controller = useToolCallContext("ToolCallContent");
  if (!controller.isOpen()) return null;
  const showAll = controller.getShowAllProps();
  return (
    <div {...domProps(controller.getContentProps(), props)}>
      {children ?? (
        <>
          <ToolCallInput />
          <ToolCallOutput />
        </>
      )}
      {showAll.attributes?.hidden ? null : (
        <>
          <p {...domProps(controller.getTruncatedProps())}>{controller.getTruncatedText()}</p>
          <button {...domProps(showAll)}>{controller.getShowAllLabel()}</button>
        </>
      )}
    </div>
  );
}

export interface ToolCallSectionProps extends HTMLAttributes<HTMLElement> {
  /** The heading's level. @default 4 */
  headingLevel?: 2 | 3 | 4 | 5 | 6;
}

/** The arguments, as text: never Markdown, never HTML. Nothing when there are none. */
export function ToolCallInput({ headingLevel = 4, ...props }: ToolCallSectionProps) {
  const controller = useToolCallContext("ToolCallInput");
  const input = controller.getInputText();
  if (input === undefined) return null;
  const Heading = `h${headingLevel}` as const;
  return (
    <section {...domProps(controller.getInputProps(), props)}>
      <Heading {...domProps(controller.getInputLabelProps())}>{controller.getInputLabel()}</Heading>
      <pre {...domProps(controller.getInputValueProps())}>{input.text}</pre>
    </section>
  );
}

/** The result, or the error, as text: never Markdown, never HTML. Nothing when there is none. */
export function ToolCallOutput({ headingLevel = 4, ...props }: ToolCallSectionProps) {
  const controller = useToolCallContext("ToolCallOutput");
  const output = controller.getOutputText();
  if (output === undefined) return null;
  const Heading = `h${headingLevel}` as const;
  return (
    <section {...domProps(controller.getOutputProps(), props)}>
      <Heading {...domProps(controller.getOutputLabelProps())}>
        {controller.getOutputLabel()}
      </Heading>
      <pre {...domProps(controller.getOutputValueProps())}>{output.text}</pre>
    </section>
  );
}

export interface ToolCallApprovalProps extends HTMLAttributes<HTMLDivElement> {
  /** The consumer's `Confirmation`. */
  children?: ReactNode;
}

/** Where the approval goes: outside the content, visible while the call awaits approval only. */
export function ToolCallApproval({ children, ...props }: ToolCallApprovalProps) {
  const controller = useToolCallContext("ToolCallApproval");
  if (!controller.needsApproval()) return null;
  return <div {...domProps(controller.getApprovalProps(), props)}>{children}</div>;
}
