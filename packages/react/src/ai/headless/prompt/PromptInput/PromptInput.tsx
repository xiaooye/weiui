"use client";
import { mergeDOMProps } from "@weiui/core";
import type { PromptAttachment, PromptEdit } from "@weiui/core/ai";
import {
  type ButtonHTMLAttributes,
  type FormHTMLAttributes,
  type HTMLAttributes,
  type ReactNode,
  type Ref,
  type TextareaHTMLAttributes,
  useCallback,
  useMemo,
  useRef,
} from "react";
import { domProps } from "../../../../headless/utils/dom-props";
import { keepTyped } from "../../../../headless/utils/keep-typed";
import { mergeRefs } from "../../../../headless/utils/merge-refs";
import { useOptionalPromptAttachments } from "../PromptAttachments/context";
import { useOptionalPromptTrigger } from "../PromptTrigger/context";
import { applyEditAsTyping, isThenable, useIsomorphicLayoutEffect } from "../shared";
import { PromptInputContext, usePromptInputContext } from "./context";
import { type UsePromptInputOptions, usePromptInput } from "./use-prompt-input";

/** What is sent with the text. */
export interface PromptSubmitDetails {
  /** The attachments of the `PromptAttachments` around the prompt, if any. */
  attachments: readonly PromptAttachment[];
}

export interface PromptInputProps
  extends Omit<UsePromptInputOptions, "onSubmit">,
    Omit<FormHTMLAttributes<HTMLFormElement>, "onSubmit" | "defaultValue" | "onChange"> {
  /**
   * Sends the text, with the attachments. Answer `false` to veto the send: nothing is cleared. A
   * promise that rejects or resolves to `false` gives the text (and keeps the attachments) back.
   * Without one, a send is done at once, as a form without a handler's is.
   */
  onSubmit?: (value: string, details: PromptSubmitDetails) => unknown;
  ref?: Ref<HTMLFormElement>;
  children?: ReactNode;
}

/**
 * The composer: a form holding the textarea (`PromptInputTextarea`), the toolbar and its Send/Stop
 * button. Inside a `PromptAttachments` it takes pasted and dropped files and waits for uploads;
 * inside a `PromptTrigger` its textarea opens the command and mention lists.
 */
export function PromptInput({
  id,
  value,
  defaultValue,
  onValueChange,
  label,
  onSubmit,
  onStop,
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
  children,
  ...props
}: PromptInputProps) {
  const attachments = useOptionalPromptAttachments();
  const files = attachments?.controller;
  const held = files?.getState().attachments;
  const controller = usePromptInput({
    id,
    value,
    defaultValue,
    onValueChange,
    label,
    onStop,
    streaming,
    submitWhileStreaming,
    submitKey,
    attached: attached ?? (held !== undefined && held.length > 0),
    attachmentsPending: attachmentsPending ?? files?.isPending() ?? false,
    minRows,
    maxRows,
    maxLength,
    disabled,
    clearOnSubmit,
    onSubmit: (text) => {
      const sent = files?.getAttachments() ?? [];
      const result = onSubmit?.(text, { attachments: sent });
      if (result === false || files === undefined || sent.length === 0) return result;
      if (clearOnSubmit === false) return result;
      // The attachments go with the text; they stay until a pending send is known to have gone.
      if (isThenable(result))
        result.then(
          (outcome) => {
            if (outcome !== false) files.clear();
          },
          () => {},
        );
      else files.clear();
      return result;
    },
  });
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const pendingCaret = useRef<number | undefined>(undefined);

  const applyEdit = useCallback(
    (edit: PromptEdit) => {
      const textarea = textareaRef.current;
      if (textarea !== null && applyEditAsTyping(textarea, edit)) return;
      controller.setValue(edit.value);
      pendingCaret.current = edit.caret;
      textarea?.focus();
    },
    [controller],
  );

  // An edit written as a value: the caret goes after it once the value is on the page.
  useIsomorphicLayoutEffect(() => {
    const textarea = textareaRef.current;
    const caret = pendingCaret.current;
    if (textarea === null || caret === undefined || textarea.value !== controller.getValue())
      return;
    pendingCaret.current = undefined;
    textarea.setSelectionRange(caret, caret);
  });

  const root =
    files === undefined
      ? controller.getRootProps()
      : mergeDOMProps(controller.getRootProps(), files.getDropTargetProps());
  return (
    <PromptInputContext.Provider value={{ controller, textareaRef, applyEdit }}>
      <form {...domProps(root, props)}>{children}</form>
    </PromptInputContext.Provider>
  );
}

export interface PromptInputTextareaProps
  extends Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, "value" | "defaultValue"> {
  ref?: Ref<HTMLTextAreaElement>;
  /** Render the visually hidden hint ("Enter to send…") after the textarea. @default true */
  hint?: boolean;
}

const supportsFieldSizing = () =>
  typeof CSS !== "undefined" &&
  typeof CSS.supports === "function" &&
  CSS.supports("field-sizing", "content");

/**
 * The textarea: named, described by the hint, sending on Enter (never while an input method
 * composes). It grows with its text: by CSS `field-sizing` where the browser has it, else by
 * measuring.
 */
export function PromptInputTextarea({ ref, hint = true, ...props }: PromptInputTextareaProps) {
  const { controller, textareaRef, applyEdit } = usePromptInputContext("PromptInputTextarea");
  const attachments = useOptionalPromptAttachments();
  const trigger = useOptionalPromptTrigger();
  const setRef = useMemo(
    () => mergeRefs<HTMLTextAreaElement>(textareaRef, ref),
    [textareaRef, ref],
  );
  if (trigger !== null) trigger.writer.current = applyEdit;

  useIsomorphicLayoutEffect(() => {
    const textarea = textareaRef.current;
    if (textarea === null || supportsFieldSizing()) return;
    const view = textarea.ownerDocument.defaultView;
    const styles = view?.getComputedStyle(textarea);
    const number = (value: string | undefined) => Number.parseFloat(value ?? "") || 0;
    textarea.style.height = "auto";
    const fit = controller.fit({
      scrollHeight: textarea.scrollHeight,
      lineHeight: number(styles?.lineHeight) || 20,
      paddingY: number(styles?.paddingTop) + number(styles?.paddingBottom),
      borderY: number(styles?.borderTopWidth) + number(styles?.borderBottomWidth),
    });
    textarea.style.height = `${fit.height}px`;
    textarea.style.overflowY = fit.overflowY;
  });

  // The list's keys come first: Enter that chooses an item is never a send.
  const merged = mergeDOMProps(
    trigger?.controller.getTextareaProps() ?? {},
    attachments?.controller.getPasteTargetProps() ?? {},
    controller.getTextareaProps(),
  );
  return (
    <>
      <textarea
        {...domProps(merged, {
          ref: setRef,
          // React asks a field given a value for an onChange; Core takes the typing from `input`.
          onChange: keepTyped,
          ...props,
        })}
      />
      {hint ? <PromptInputHint /> : null}
    </>
  );
}

export interface PromptInputHintProps extends HTMLAttributes<HTMLDivElement> {
  /** @default "Enter to send, Shift+Enter for a new line", or the Ctrl+Enter wording */
  children?: ReactNode;
}

/**
 * How to send, visually hidden: the textarea's description. `PromptInputTextarea` renders it; render
 * it yourself only with `hint={false}` on the textarea.
 */
export function PromptInputHint({ children, ...props }: PromptInputHintProps) {
  const { controller } = usePromptInputContext("PromptInputHint");
  return (
    <div {...domProps(controller.getHintProps(), { className: "wui-sr-only", ...props })}>
      {children ?? controller.getHintText()}
    </div>
  );
}

export interface PromptInputToolbarProps extends HTMLAttributes<HTMLDivElement> {
  children?: ReactNode;
}

/** The row under the textarea: attach and voice at its start, Send/Stop at its end. */
export function PromptInputToolbar({ children, ...props }: PromptInputToolbarProps) {
  const { controller } = usePromptInputContext("PromptInputToolbar");
  return <div {...domProps(controller.getToolbarProps(), props)}>{children}</div>;
}

export interface PromptInputSubmitProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  ref?: Ref<HTMLButtonElement>;
  /** The button's content (an icon); its name is "Send message" or "Stop response" either way. */
  children?: ReactNode;
}

/**
 * Send, and Stop while a response streams: one button that is never swapped, so focus stays on it
 * as a response starts and ends.
 */
export function PromptInputSubmit({ children, ...props }: PromptInputSubmitProps) {
  const { controller } = usePromptInputContext("PromptInputSubmit");
  return <button {...domProps(controller.getSubmitProps(), props)}>{children}</button>;
}
