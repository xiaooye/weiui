"use client";
import type { PromptAttachment as Attachment } from "@weiui/core/ai";
import {
  PromptAttachment as HeadlessPromptAttachment,
  PromptAttachmentRemove as HeadlessPromptAttachmentRemove,
  PromptAttachmentRetry as HeadlessPromptAttachmentRetry,
  PromptAttachmentsList as HeadlessPromptAttachmentsList,
  PromptAttachmentsPick as HeadlessPromptAttachmentsPick,
  PromptAttachmentError,
  PromptAttachmentName,
  PromptAttachmentProgress,
  type PromptAttachmentProps,
  type PromptAttachmentRemoveProps,
  type PromptAttachmentRetryProps,
  type PromptAttachmentsListProps,
  type PromptAttachmentsPickProps,
} from "../../../headless/prompt/PromptAttachments";
import { AttachIcon, RemoveIcon, RetryIcon } from "../icons";

export {
  PromptAttachmentError,
  type PromptAttachmentErrorProps,
  PromptAttachmentName,
  type PromptAttachmentNameProps,
  PromptAttachmentProgress,
  type PromptAttachmentProgressProps,
  type PromptAttachmentProps,
  type PromptAttachmentRemoveProps,
  type PromptAttachmentRetryProps,
  PromptAttachments,
  PromptAttachmentsDropOverlay,
  type PromptAttachmentsDropOverlayProps,
  type PromptAttachmentsListProps,
  type PromptAttachmentsPickProps,
  type PromptAttachmentsProps,
  PromptAttachmentsRejections,
  type PromptAttachmentsRejectionsProps,
} from "../../../headless/prompt/PromptAttachments";

/** The paperclip button that opens the file picker. */
export function PromptAttachmentsPick({ children, ...props }: PromptAttachmentsPickProps) {
  return (
    <HeadlessPromptAttachmentsPick {...props}>
      {children ?? <AttachIcon />}
    </HeadlessPromptAttachmentsPick>
  );
}

/** "Retry {name}", with its icon. */
export function PromptAttachmentRetry({ children, ...props }: PromptAttachmentRetryProps) {
  return (
    <HeadlessPromptAttachmentRetry {...props}>
      {children ?? <RetryIcon />}
    </HeadlessPromptAttachmentRetry>
  );
}

/** "Remove {name}", with its icon. */
export function PromptAttachmentRemove({ children, ...props }: PromptAttachmentRemoveProps) {
  return (
    <HeadlessPromptAttachmentRemove {...props}>
      {children ?? <RemoveIcon />}
    </HeadlessPromptAttachmentRemove>
  );
}

/** What an attachment shows: its name, its progress or its error with Retry, and Remove. */
function AttachmentContent({ attachment }: { attachment: Attachment }) {
  return (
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
  );
}

/** One attachment, its buttons with their icons. */
export function PromptAttachment({ attachment, children, ...props }: PromptAttachmentProps) {
  return (
    <HeadlessPromptAttachment attachment={attachment} {...props}>
      {children ?? <AttachmentContent attachment={attachment} />}
    </HeadlessPromptAttachment>
  );
}

/** The attachments, a named list; nothing while there are none. */
export function PromptAttachmentsList({ children, ...props }: PromptAttachmentsListProps) {
  return (
    <HeadlessPromptAttachmentsList {...props}>
      {children ?? ((attachment: Attachment) => <AttachmentContent attachment={attachment} />)}
    </HeadlessPromptAttachmentsList>
  );
}
