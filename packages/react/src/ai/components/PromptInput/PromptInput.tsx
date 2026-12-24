// Generated from packages/core/src/blueprint/components/ai/prompt-input.ts by packages/react/scripts/generate.ts: change the blueprint, not this file.
// @generated 2b393900aaeaab7a
"use client";
import {
  type PromptInputController,
  type PromptSubmitDetails,
  supportsFieldSizing,
} from "@weiui/core/ai";
import {
  type ComponentPropsWithoutRef,
  createContext,
  forwardRef,
  type ReactNode,
  useContext,
  useMemo,
  useRef,
} from "react";
import { usePromptInput } from "../../../ai/headless/prompt/PromptInput/use-prompt-input";
import { useAccessibleNameRef, useControlLabelRef } from "../../../headless/hooks/use-diagnostics";
import { useMeasure } from "../../../headless/hooks/use-page";
import { requireRoot } from "../../../headless/utils/diagnostics";
import { domProps } from "../../../headless/utils/dom-props";
import { mergeRefs } from "../../../headless/utils/merge-refs";
import { Slot } from "../../../headless/utils/slot";
import { cn } from "../../../utils/cn";
import { PromptAttachmentsContext } from "../PromptAttachments/PromptAttachments";
import { PromptTriggerContext } from "../PromptTrigger/PromptTrigger";

/** What PromptInput gives its parts: a new object each render, so that each reads the controller afresh. */
export const PromptInputContext = /* @__PURE__ */ createContext<{
  readonly controller: PromptInputController;
} | null>(null);

/**
 * Its `submit` listener (`@submit`) is handed the text and `{ attachments }`; its answer `false`
 * vetoes the send, and a promise that rejects or resolves to `false` gives the text back.
 */
export interface PromptInputProps
  extends Omit<
    ComponentPropsWithoutRef<"form">,
    | "asChild"
    | "attached"
    | "attachmentsPending"
    | "children"
    | "clearOnSubmit"
    | "defaultValue"
    | "disabled"
    | "label"
    | "maxLength"
    | "maxRows"
    | "minRows"
    | "onStop"
    | "onSubmit"
    | "onValueChange"
    | "streaming"
    | "submitKey"
    | "submitWhileStreaming"
    | "value"
  > {
  /**
   * The owner's value, while it holds one: shown as given, and changes are only reported. With
   * `onValueChange`, the owner holds it.
   */
  value?: string;
  /** The value at first, while it holds its own state. */
  defaultValue?: string;
  /** The textarea's accessible name. */
  label?: string;
  /**
   * Sends the text, with the attachments of its `attachments`. It may answer `false` to veto the
   * send: the text stays as it is. A promise is waited on: if it rejects or resolves to `false`,
   * the text comes back into a textarea that is still empty. Anything else is a send, and so is no
   * `onSubmit` at all: a send that is done at once, as a form without a handler is.
   */
  onSubmit?: (value: string, details: PromptSubmitDetails) => unknown;
  /** A response is streaming: the button is Stop, and sending waits. */
  streaming?: boolean;
  /** Enter sends even while a response streams. */
  submitWhileStreaming?: boolean;
  submitKey?: "enter" | "mod-enter";
  /** Files are attached: a prompt with no text may be sent. */
  attached?: boolean;
  /** Attachments are still uploading: sending waits. */
  attachmentsPending?: boolean;
  minRows?: number;
  maxRows?: number;
  maxLength?: number;
  /** Nothing can be typed or sent; the text stays readable and focusable. */
  disabled?: boolean;
  /** The text is emptied once it is sent. */
  clearOnSubmit?: boolean;
  /** Called with the value an interaction asks for. */
  onValueChange?: (value: string) => void;
  /** The Stop button was pressed while a response streams. */
  onStop?: () => void;
  /** PromptInputTextarea, toolbar, hint and submit controls forming the prompt. */
  children?: ReactNode;
  /**
   * Render the single child element in place of this part's own element, with the part's props
   * merged onto it; what the part would render inside it is the child's own.
   */
  asChild?: boolean;
}

/**
 * Its `submit` listener (`@submit`) is handed the text and `{ attachments }`; its answer `false`
 * vetoes the send, and a promise that rejects or resolves to `false` gives the text back.
 */
export const PromptInput = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLFormElement, PromptInputProps>(function PromptInput(
    {
      value,
      defaultValue = "",
      label,
      onSubmit,
      streaming = false,
      submitWhileStreaming = false,
      submitKey = "enter",
      attached,
      attachmentsPending,
      minRows = 1,
      maxRows = 8,
      maxLength,
      disabled = false,
      clearOnSubmit = true,
      onValueChange,
      onStop,
      asChild = false,
      children,
      className,
      ...rest
    },
    ref,
  ) {
    const promptAttachments = useContext(PromptAttachmentsContext);
    const promptTrigger = useContext(PromptTriggerContext);
    const controller = usePromptInput({
      id: rest.id,
      value,
      defaultValue,
      onValueChange,
      label,
      onSubmit,
      onStop: () => onStop?.(),
      streaming,
      submitWhileStreaming,
      submitKey,
      attached,
      attachmentsPending,
      minRows,
      maxRows,
      maxLength,
      disabled,
      clearOnSubmit,
      attachments: promptAttachments?.controller,
      trigger: promptTrigger?.controller,
    });
    const elementProps = {
      ...domProps<ComponentPropsWithoutRef<"form">>(controller.getRootProps(), rest),
      className,
    } as const;
    return (
      <PromptInputContext.Provider value={{ controller }}>
        {asChild ? (
          <Slot ref={ref} {...elementProps}>
            {children}
          </Slot>
        ) : (
          <form ref={ref} {...elementProps}>
            {children}
          </form>
        )}
      </PromptInputContext.Provider>
    );
  }),
  { displayName: "PromptInput" },
);

/**
 * Named, described by the hint, sending on Enter. It renders the visually hidden hint after
 * itself unless `hint` is false.
 */
export interface PromptInputTextareaProps
  extends Omit<ComponentPropsWithoutRef<"textarea">, "children" | "hint"> {
  /** Render the hint after the textarea. */
  hint?: boolean;
  /** This part has no default content slot; children are not rendered. */
  children?: ReactNode;
}

/**
 * Named, described by the hint, sending on Enter. It renders the visually hidden hint after
 * itself unless `hint` is false.
 */
export const PromptInputTextarea = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLTextAreaElement, PromptInputTextareaProps>(
    function PromptInputTextarea({ hint = true, children, className, ...rest }, ref) {
      const root = requireRoot(
        useContext(PromptInputContext),
        "PromptInput",
        "PromptInputTextarea",
      );
      const controller = root.controller;
      const textareaRef = useRef<HTMLTextAreaElement>(null);
      useMeasure(textareaRef, "contentHeight", {
        into: (reading) => controller.fit(reading),
        while: !supportsFieldSizing(),
        style: (measured) => ({
          height: measured.height === undefined ? undefined : `${measured.height}px`,
          "overflow-y": measured.overflowY,
        }),
      });
      const setRef = useMemo(() => mergeRefs<HTMLTextAreaElement>(ref, textareaRef), [ref]);
      const labelRef = useControlLabelRef<HTMLTextAreaElement>("PromptInputTextarea", setRef);
      return (
        <>
          <textarea
            ref={labelRef}
            {...domProps<ComponentPropsWithoutRef<"textarea">>(controller.getTextareaProps(), rest)}
            className={className}
          />
          {hint ? <PromptInputHint /> : null}
        </>
      );
    },
  ),
  { displayName: "PromptInputTextarea" },
);

/**
 * How to send, visually hidden: the textarea's description ("Enter to send, Shift+Enter for a new
 * line"). The textarea renders it; render it yourself only with `hint` false on the textarea.
 */
export interface PromptInputHintProps extends Omit<ComponentPropsWithoutRef<"div">, "children"> {
  /** Custom hint text; defaults to the controller's current hint. */
  children?: ReactNode;
}

/**
 * How to send, visually hidden: the textarea's description ("Enter to send, Shift+Enter for a new
 * line"). The textarea renders it; render it yourself only with `hint` false on the textarea.
 */
export const PromptInputHint = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLDivElement, PromptInputHintProps>(function PromptInputHint(
    { children, className, ...rest },
    ref,
  ) {
    const root = requireRoot(useContext(PromptInputContext), "PromptInput", "PromptInputHint");
    const controller = root.controller;
    return (
      <div
        ref={ref}
        {...domProps<ComponentPropsWithoutRef<"div">>(controller.getHintProps(), rest)}
        className={cn("wui-sr-only", className)}
      >
        {children ?? controller.getHintText()}
      </div>
    );
  }),
  { displayName: "PromptInputHint" },
);

/** The row under the textarea: attach and voice at its start, Send/Stop at its end. */
export interface PromptInputToolbarProps
  extends Omit<ComponentPropsWithoutRef<"div">, "asChild" | "children"> {
  /** Controls accompanying the prompt textarea. */
  children?: ReactNode;
  /**
   * Render the single child element in place of this part's own element, with the part's props
   * merged onto it; what the part would render inside it is the child's own.
   */
  asChild?: boolean;
}

/** The row under the textarea: attach and voice at its start, Send/Stop at its end. */
export const PromptInputToolbar = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLDivElement, PromptInputToolbarProps>(function PromptInputToolbar(
    { asChild = false, children, className, ...rest },
    ref,
  ) {
    const root = requireRoot(useContext(PromptInputContext), "PromptInput", "PromptInputToolbar");
    const controller = root.controller;
    const elementProps = {
      ...domProps<ComponentPropsWithoutRef<"div">>(controller.getToolbarProps(), rest),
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
  { displayName: "PromptInputToolbar" },
);

/**
 * Send, and Stop while a response streams: named "Send message" or "Stop response" whatever its
 * content (an icon).
 */
export interface PromptInputSubmitProps
  extends Omit<ComponentPropsWithoutRef<"button">, "children"> {
  /** Custom submit-button content, replacing the default submit or stop presentation. */
  children?: ReactNode;
}

/**
 * Send, and Stop while a response streams: named "Send message" or "Stop response" whatever its
 * content (an icon).
 */
export const PromptInputSubmit = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLButtonElement, PromptInputSubmitProps>(function PromptInputSubmit(
    { children, className, ...rest },
    ref,
  ) {
    const root = requireRoot(useContext(PromptInputContext), "PromptInput", "PromptInputSubmit");
    const controller = root.controller;
    const nameRef = useAccessibleNameRef<HTMLButtonElement>("PromptInputSubmit", false, ref);
    return (
      <button
        ref={nameRef}
        {...domProps<ComponentPropsWithoutRef<"button">>(controller.getSubmitProps(), rest)}
        className={className}
      >
        {children ??
          (controller.getSubmitState() === "streaming" ? (
            <svg
              viewBox="0 0 24 24"
              width="20"
              height="20"
              aria-hidden="true"
              focusable="false"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <rect x="7" y="7" width="10" height="10" rx="1.5" fill="currentColor" />
            </svg>
          ) : (
            <svg
              viewBox="0 0 24 24"
              width="20"
              height="20"
              aria-hidden="true"
              focusable="false"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M12 19V5" />
              <path d="m5 12 7-7 7 7" />
            </svg>
          ))}
      </button>
    );
  }),
  { displayName: "PromptInputSubmit" },
);
