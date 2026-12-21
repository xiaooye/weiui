// Generated from packages/core/src/blueprint/components/ai/tool-call.ts by packages/react/scripts/generate.ts: change the blueprint, not this file.
// @generated 872f2e9a2328a406
"use client";
import type { ToolCallStatus as CoreToolCallStatus, ToolCallController } from "@weiui/core/ai";
import {
  type ComponentPropsWithoutRef,
  createContext,
  forwardRef,
  type ReactNode,
  useContext,
} from "react";
import { useToolCall } from "../../../ai/headless/activity/ToolCall/use-tool-call";
import { useAccessibleNameRef } from "../../../headless/hooks/use-diagnostics";
import { requireRoot } from "../../../headless/utils/diagnostics";
import { domProps } from "../../../headless/utils/dom-props";
import { Slot } from "../../../headless/utils/slot";

/** What ToolCall gives its parts: a new object each render, so that each reads the controller afresh. */
const ToolCallContext = /* @__PURE__ */ createContext<{
  readonly controller: ToolCallController;
} | null>(null);

export interface ToolCallProps
  extends Omit<
    ComponentPropsWithoutRef<"div">,
    | "approval"
    | "children"
    | "defaultOpen"
    | "error"
    | "formatValue"
    | "input"
    | "inputSummary"
    | "maxChars"
    | "name"
    | "onOpenChange"
    | "open"
    | "output"
    | "status"
    | "title"
  > {
  /** The tool's machine name. */
  name: string;
  /** Its human name, shown instead of `name`. */
  title?: string;
  status: CoreToolCallStatus;
  /** The arguments: untrusted, shown as text. */
  input?: unknown;
  /** A one-line summary of `input`; derived from it when absent. */
  inputSummary?: string;
  /** The result: untrusted, shown as text. */
  output?: unknown;
  /** What went wrong, for a failed call. */
  error?: string;
  /**
   * The owner's open, while it holds one: shown as given, and changes are only reported. With
   * `onOpenChange`, the owner holds it.
   */
  open?: boolean;
  /** The open at first, while it holds its own state. */
  defaultOpen?: boolean;
  /** Characters of input or output shown before "Show all". */
  maxChars?: number;
  /** How a value becomes text. */
  formatValue?: (value: unknown) => string;
  /** Called with the open an interaction asks for. */
  onOpenChange?: (open: boolean) => void;
  /** The content of its `approval` slot. */
  approval?: ReactNode;
  /** Custom tool-call composition replacing its default trigger and details. */
  children?: ReactNode;
}

export const ToolCall = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLDivElement, ToolCallProps>(function ToolCall(
    {
      name,
      title,
      status,
      input,
      inputSummary,
      output,
      error,
      open,
      defaultOpen = false,
      maxChars = 20000,
      formatValue,
      onOpenChange,
      approval,
      children,
      className,
      ...rest
    },
    ref,
  ) {
    const controller = useToolCall({
      id: rest.id,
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
        <div
          ref={ref}
          {...domProps<ComponentPropsWithoutRef<"div">>(controller.getRootProps(), rest)}
          className={className}
        >
          {children ?? (
            <>
              <ToolCallTrigger />
              <ToolCallContent />
              {approval != null ? <ToolCallApproval>{approval}</ToolCallApproval> : null}
            </>
          )}
        </div>
      </ToolCallContext.Provider>
    );
  }),
  { displayName: "ToolCall" },
);

/**
 * The disclosure button: its name says the tool, its summary and its status. Its content replaces
 * them.
 */
export interface ToolCallTriggerProps extends Omit<ComponentPropsWithoutRef<"button">, "children"> {
  /** Custom control content for expanding or collapsing the tool call. */
  children?: ReactNode;
}

/**
 * The disclosure button: its name says the tool, its summary and its status. Its content replaces
 * them.
 */
export const ToolCallTrigger = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLButtonElement, ToolCallTriggerProps>(function ToolCallTrigger(
    { children, className, ...rest },
    ref,
  ) {
    const root = requireRoot(useContext(ToolCallContext), "ToolCall", "ToolCallTrigger");
    const controller = root.controller;
    const nameRef = useAccessibleNameRef<HTMLButtonElement>("ToolCallTrigger", false, ref);
    return (
      <button
        ref={nameRef}
        {...domProps<ComponentPropsWithoutRef<"button">>(controller.getTriggerProps(), rest)}
        className={className}
      >
        {children ?? (
          <>
            <span {...domProps<ComponentPropsWithoutRef<"span">>(controller.getNameProps())}>
              {controller.getName()}
            </span>
            {!(controller.getSummary() === "") ? (
              <>
                {" "}
                <span {...domProps<ComponentPropsWithoutRef<"span">>(controller.getSummaryProps())}>
                  {controller.getSummary()}
                </span>
              </>
            ) : null}{" "}
            <ToolCallStatus />
          </>
        )}
      </button>
    );
  }),
  { displayName: "ToolCallTrigger" },
);

/** The status in words, with an icon for the eye only. */
export interface ToolCallStatusProps extends Omit<ComponentPropsWithoutRef<"span">, "children"> {
  /** This part has no default content slot; children are not rendered. */
  children?: ReactNode;
}

/** The status in words, with an icon for the eye only. */
export const ToolCallStatus = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLSpanElement, ToolCallStatusProps>(function ToolCallStatus(
    { children, className, ...rest },
    ref,
  ) {
    const root = requireRoot(useContext(ToolCallContext), "ToolCall", "ToolCallStatus");
    const controller = root.controller;
    return (
      <span
        ref={ref}
        {...domProps<ComponentPropsWithoutRef<"span">>(controller.getStatusProps(), rest)}
        className={className}
      >
        <span {...domProps<ComponentPropsWithoutRef<"span">>(controller.getStatusIconProps())} />
        {controller.getStatusText()}
      </span>
    );
  }),
  { displayName: "ToolCallStatus" },
);

/**
 * Input and output (its content replaces them), rendered only while open. After them, when either
 * was shortened, a note and "Show all".
 */
export interface ToolCallContentProps extends Omit<ComponentPropsWithoutRef<"div">, "children"> {
  /** Custom input and output details replacing the default sections. */
  children?: ReactNode;
}

/**
 * Input and output (its content replaces them), rendered only while open. After them, when either
 * was shortened, a note and "Show all".
 */
export const ToolCallContent = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLDivElement, ToolCallContentProps>(function ToolCallContent(
    { children, className, ...rest },
    ref,
  ) {
    const root = requireRoot(useContext(ToolCallContext), "ToolCall", "ToolCallContent");
    const controller = root.controller;
    if (!controller.isOpen()) return null;
    return (
      <div
        ref={ref}
        {...domProps<ComponentPropsWithoutRef<"div">>(controller.getContentProps(), rest)}
        className={className}
      >
        {children ?? (
          <>
            <ToolCallInput />
            <ToolCallOutput />
          </>
        )}
        {!controller.getShowAllProps()?.attributes?.hidden ? (
          <>
            <p {...domProps<ComponentPropsWithoutRef<"p">>(controller.getTruncatedProps())}>
              {controller.getTruncatedText()}
            </p>
            <button {...domProps<ComponentPropsWithoutRef<"button">>(controller.getShowAllProps())}>
              {controller.getShowAllLabel()}
            </button>
          </>
        ) : null}
      </div>
    );
  }),
  { displayName: "ToolCallContent" },
);

/** The arguments, as text: never Markdown, never HTML. Nothing when there are none. */
export interface ToolCallInputProps
  extends Omit<ComponentPropsWithoutRef<"section">, "children" | "headingLevel"> {
  /** The heading's level. */
  headingLevel?: 2 | 3 | 4 | 5 | 6;
  /** This part has no default content slot; children are not rendered. */
  children?: ReactNode;
}

/** The arguments, as text: never Markdown, never HTML. Nothing when there are none. */
export const ToolCallInput = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLElement, ToolCallInputProps>(function ToolCallInput(
    { headingLevel = 4, children, className, ...rest },
    ref,
  ) {
    const root = requireRoot(useContext(ToolCallContext), "ToolCall", "ToolCallInput");
    const controller = root.controller;
    const Tag = `h${headingLevel}` as const;
    if (!(controller.getInputText() != null)) return null;
    return (
      <section
        ref={ref}
        {...domProps<ComponentPropsWithoutRef<"section">>(controller.getInputProps(), rest)}
        className={className}
      >
        <Tag {...domProps<ComponentPropsWithoutRef<"div">>(controller.getInputLabelProps())}>
          {controller.getInputLabel()}
        </Tag>
        <pre {...domProps<ComponentPropsWithoutRef<"pre">>(controller.getInputValueProps())}>
          {controller.getInputText()?.text}
        </pre>
      </section>
    );
  }),
  { displayName: "ToolCallInput" },
);

/** The result, or the error, as text: never Markdown, never HTML. Nothing when there is none. */
export interface ToolCallOutputProps
  extends Omit<ComponentPropsWithoutRef<"section">, "children" | "headingLevel"> {
  /** The heading's level. */
  headingLevel?: 2 | 3 | 4 | 5 | 6;
  /** This part has no default content slot; children are not rendered. */
  children?: ReactNode;
}

/** The result, or the error, as text: never Markdown, never HTML. Nothing when there is none. */
export const ToolCallOutput = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLElement, ToolCallOutputProps>(function ToolCallOutput(
    { headingLevel = 4, children, className, ...rest },
    ref,
  ) {
    const root = requireRoot(useContext(ToolCallContext), "ToolCall", "ToolCallOutput");
    const controller = root.controller;
    const Tag = `h${headingLevel}` as const;
    if (!(controller.getOutputText() != null)) return null;
    return (
      <section
        ref={ref}
        {...domProps<ComponentPropsWithoutRef<"section">>(controller.getOutputProps(), rest)}
        className={className}
      >
        <Tag {...domProps<ComponentPropsWithoutRef<"div">>(controller.getOutputLabelProps())}>
          {controller.getOutputLabel()}
        </Tag>
        <pre {...domProps<ComponentPropsWithoutRef<"pre">>(controller.getOutputValueProps())}>
          {controller.getOutputText()?.text}
        </pre>
      </section>
    );
  }),
  { displayName: "ToolCallOutput" },
);

/**
 * Where the approval (the consumer's Confirmation) goes: outside the content, visible while the
 * call awaits approval only.
 */
export interface ToolCallApprovalProps
  extends Omit<ComponentPropsWithoutRef<"div">, "asChild" | "children"> {
  /** Approval controls for the tool call. */
  children?: ReactNode;
  /**
   * Render the single child element in place of this part's own element, with the part's props
   * merged onto it; what the part would render inside it is the child's own.
   */
  asChild?: boolean;
}

/**
 * Where the approval (the consumer's Confirmation) goes: outside the content, visible while the
 * call awaits approval only.
 */
export const ToolCallApproval = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLDivElement, ToolCallApprovalProps>(function ToolCallApproval(
    { asChild = false, children, className, ...rest },
    ref,
  ) {
    const root = requireRoot(useContext(ToolCallContext), "ToolCall", "ToolCallApproval");
    const controller = root.controller;
    if (!controller.needsApproval()) return null;
    const elementProps = {
      ...domProps<ComponentPropsWithoutRef<"div">>(controller.getApprovalProps(), rest),
      className,
    } as const;
    return asChild ? (
      <Slot ref={ref} {...elementProps}>
        {children}
      </Slot>
    ) : (
      <div ref={ref} {...elementProps}>
        {children}
      </div>
    );
  }),
  { displayName: "ToolCallApproval" },
);
