"use client";
import type { PromptAttachment as Attachment } from "@weiui/core/ai";
import type {
  ButtonHTMLAttributes,
  HTMLAttributes,
  LiHTMLAttributes,
  MouseEvent,
  ReactNode,
} from "react";
import { useEffect, useRef } from "react";
import { domProps } from "../../../../headless/utils/dom-props";
import { useIsomorphicLayoutEffect } from "../shared";
import {
  PromptAttachmentItemContext,
  PromptAttachmentsContext,
  usePromptAttachmentItem,
  usePromptAttachmentsContext,
} from "./context";
import { type UsePromptAttachmentsOptions, usePromptAttachments } from "./use-prompt-attachments";

export interface PromptAttachmentsProps extends UsePromptAttachmentsOptions {
  /** The prompt (`PromptInput`) and the attachments' parts: it renders no element of its own. */
  children?: ReactNode;
}

/**
 * Files added to the prompt by paste, drop or picker. Place it around a `PromptInput`: the prompt
 * then takes pasted files, accepts dropped ones, waits for uploads before sending, and sends the
 * attachments with the text. It renders no element of its own.
 */
export function PromptAttachments({ children, ...options }: PromptAttachmentsProps) {
  const controller = usePromptAttachments(options);
  // The owner's attachments, told to Core as they change.
  const held = options.attachments;
  useEffect(() => {
    if (held !== undefined) controller.syncAttachments(held);
  }, [controller, held]);
  const waiting = useRef<{ goneId: string; targetId: string } | undefined>(undefined);

  useIsomorphicLayoutEffect(() => {
    const pending = waiting.current;
    if (pending === undefined || typeof document === "undefined") return;
    if (document.getElementById(pending.goneId) !== null) return;
    waiting.current = undefined;
    const focused = document.activeElement;
    if (focused === null || focused === document.body)
      (document.getElementById(pending.targetId) as HTMLElement | null)?.focus();
  });

  return (
    <PromptAttachmentsContext.Provider
      value={{
        controller,
        focusWhenGone: (goneId, targetId) => {
          waiting.current = { goneId, targetId };
        },
      }}
    >
      {children}
    </PromptAttachmentsContext.Provider>
  );
}

export interface PromptAttachmentsPickProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children?: ReactNode;
}

/** The button that opens the file picker, and the picker's hidden `input` beside it. */
export function PromptAttachmentsPick({ children, ...props }: PromptAttachmentsPickProps) {
  const { controller } = usePromptAttachmentsContext("PromptAttachmentsPick");
  return (
    <>
      <button {...domProps(controller.getPickProps(), props)}>{children}</button>
      <input {...domProps(controller.getInputProps())} />
    </>
  );
}

export interface PromptAttachmentsListProps
  extends Omit<HTMLAttributes<HTMLUListElement>, "children"> {
  /** Each attachment's content, or the whole list's; by default a `PromptAttachment` for each. */
  children?: ReactNode | ((attachment: Attachment) => ReactNode);
}

/** The attachments, a named list; nothing while there are none. */
export function PromptAttachmentsList({ children, ...props }: PromptAttachmentsListProps) {
  const { controller } = usePromptAttachmentsContext("PromptAttachmentsList");
  const attachments = controller.getState().attachments;
  if (attachments.length === 0) return null;
  const items =
    typeof children === "function" || children === undefined
      ? attachments.map((attachment) =>
          typeof children === "function" ? (
            <PromptAttachment key={attachment.id} attachment={attachment}>
              {children(attachment)}
            </PromptAttachment>
          ) : (
            <PromptAttachment key={attachment.id} attachment={attachment} />
          ),
        )
      : children;
  return <ul {...domProps(controller.getListProps(), props)}>{items}</ul>;
}

export interface PromptAttachmentProps extends LiHTMLAttributes<HTMLLIElement> {
  attachment: Attachment;
  /**
   * The item's content. By default: its name, its progress while uploading, its error and Retry
   * when it failed, and Remove.
   */
  children?: ReactNode;
}

/** One attachment, described by its error once it fails. */
export function PromptAttachment({ attachment, children, ...props }: PromptAttachmentProps) {
  const { controller } = usePromptAttachmentsContext("PromptAttachment");
  return (
    <PromptAttachmentItemContext.Provider value={attachment}>
      <li {...domProps(controller.getItemProps(attachment.id), props)}>
        {children ?? (
          <>
            <PromptAttachmentName />
            {attachment.status === "uploading" ? <PromptAttachmentProgress /> : null}
            {attachment.status === "error" ? (
              <>
                <PromptAttachmentError />
                <PromptAttachmentRetry />
              </>
            ) : null}
            <PromptAttachmentRemove />
          </>
        )}
      </li>
    </PromptAttachmentItemContext.Provider>
  );
}

export interface PromptAttachmentNameProps extends HTMLAttributes<HTMLSpanElement> {
  /** @default the file's name, as text */
  children?: ReactNode;
}

/** The file's name: what the progress bar is named by. */
export function PromptAttachmentName({ children, ...props }: PromptAttachmentNameProps) {
  const { controller } = usePromptAttachmentsContext("PromptAttachmentName");
  const attachment = usePromptAttachmentItem("PromptAttachmentName");
  return (
    <span {...domProps(controller.getItemNameProps(attachment.id), props)}>
      {children ?? attachment.name}
    </span>
  );
}

export interface PromptAttachmentProgressProps extends HTMLAttributes<HTMLDivElement> {
  children?: ReactNode;
}

/** The upload's progress bar, read as "Uploading {name}, {percent}%". */
export function PromptAttachmentProgress({ children, ...props }: PromptAttachmentProgressProps) {
  const { controller } = usePromptAttachmentsContext("PromptAttachmentProgress");
  const attachment = usePromptAttachmentItem("PromptAttachmentProgress");
  return <div {...domProps(controller.getItemProgressProps(attachment.id), props)}>{children}</div>;
}

export interface PromptAttachmentErrorProps extends HTMLAttributes<HTMLDivElement> {
  /** @default the attachment's `error`, else "Upload failed" */
  children?: ReactNode;
}

/** Why the upload failed: the item's description. */
export function PromptAttachmentError({ children, ...props }: PromptAttachmentErrorProps) {
  const { controller } = usePromptAttachmentsContext("PromptAttachmentError");
  const attachment = usePromptAttachmentItem("PromptAttachmentError");
  return (
    <div {...domProps(controller.getItemErrorProps(attachment.id), props)}>
      {children ?? controller.getErrorText(attachment.id)}
    </div>
  );
}

export interface PromptAttachmentRetryProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children?: ReactNode;
}

/** "Retry {name}", on a failed upload. Once it goes, focus goes to the item's Remove. */
export function PromptAttachmentRetry({ children, ...props }: PromptAttachmentRetryProps) {
  const { controller, focusWhenGone } = usePromptAttachmentsContext("PromptAttachmentRetry");
  const attachment = usePromptAttachmentItem("PromptAttachmentRetry");
  const retry = controller.getItemRetryProps(attachment.id);
  return (
    <button
      {...domProps(retry, {
        ...props,
        onClick: (event: MouseEvent<HTMLButtonElement>) => {
          props.onClick?.(event);
          const goneId = retry.attributes?.id;
          if (typeof goneId === "string")
            focusWhenGone(goneId, controller.removeButtonId(attachment.id));
        },
      })}
    >
      {children}
    </button>
  );
}

export interface PromptAttachmentRemoveProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children?: ReactNode;
}

/** "Remove {name}". Focus then goes to the next item's Remove, else the previous one's, else Attach. */
export function PromptAttachmentRemove({ children, ...props }: PromptAttachmentRemoveProps) {
  const { controller } = usePromptAttachmentsContext("PromptAttachmentRemove");
  const attachment = usePromptAttachmentItem("PromptAttachmentRemove");
  const remove = controller.getItemRemoveProps(attachment.id);
  return (
    <button
      {...domProps(
        {
          ...remove,
          listeners: {
            click: (event) => {
              const button = event.currentTarget as HTMLElement | null;
              const next = controller.focusAfterRemove(attachment.id);
              remove.listeners?.click?.(event);
              // The neighbour is already on the page: focus moves before the item goes.
              if (next !== undefined)
                (button?.ownerDocument.getElementById(next) as HTMLElement | null)?.focus();
            },
          },
        },
        props,
      )}
    >
      {children}
    </button>
  );
}

export interface PromptAttachmentsDropOverlayProps extends HTMLAttributes<HTMLDivElement> {
  /** @default "Drop files to attach" */
  children?: ReactNode;
}

/** What the prompt shows while files are dragged over it; hidden from assistive technology. */
export function PromptAttachmentsDropOverlay({
  children,
  ...props
}: PromptAttachmentsDropOverlayProps) {
  const { controller } = usePromptAttachmentsContext("PromptAttachmentsDropOverlay");
  return (
    <div {...domProps(controller.getDropOverlayProps(), props)}>
      {children ?? controller.getDropText()}
    </div>
  );
}

export interface PromptAttachmentsRejectionsProps extends HTMLAttributes<HTMLDivElement> {}

/** Why the latest files were turned away, as text (they were also announced); nothing otherwise. */
export function PromptAttachmentsRejections(props: PromptAttachmentsRejectionsProps) {
  const { controller } = usePromptAttachmentsContext("PromptAttachmentsRejections");
  const { rejections } = controller.getState();
  if (rejections.length === 0) return null;
  const messages = [...new Set(rejections.map((rejection) => rejection.message))];
  return (
    <div {...domProps(controller.getRejectionsProps(), props)}>
      {messages.map((message) => (
        <p key={message}>{message}</p>
      ))}
    </div>
  );
}
