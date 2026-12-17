import type { FileRejection } from "@weiui/core";
import {
  createPromptAttachmentsController,
  type PromptAttachment,
  type PromptAttachmentsController,
} from "@weiui/core/ai";
import { useEffect } from "react";
import { useCoreController, useLatest } from "../../../../headless/hooks/use-core-controller";
import { useOwnerHeldDiagnostics } from "../../../../headless/hooks/use-diagnostics";
import { useId } from "../../../../headless/hooks/use-id";
import { usePromptAiOptions } from "../shared";

export interface UsePromptAttachmentsOptions {
  /** The base of the parts' IDs and of new attachments' (`${id}-attachment-${n}`). Generated when absent. */
  id?: string;
  /** Comma-separated MIME types (`image/*`) or extensions (`.pdf`). */
  accept?: string;
  /** The largest a file may be, in bytes. */
  maxSize?: number;
  /** The most files the prompt may hold. */
  maxFiles?: number;
  /** Several files at once. @default true */
  multiple?: boolean;
  disabled?: boolean;
  /** The attachments, when the owner holds them (it then updates their `status` and `progress`). */
  attachments?: readonly PromptAttachment[];
  defaultAttachments?: readonly PromptAttachment[];
  onAttachmentsChange?: (attachments: readonly PromptAttachment[]) => void;
  /** The attachments just added, `pending`: start their uploads here. */
  onFilesAccepted?: (added: readonly PromptAttachment[]) => void;
  /** A file turned away, with its reason and what was said about it. */
  onReject?: (rejection: FileRejection) => void;
  /** Retry was pressed on a failed upload. */
  onRetry?: (id: string) => void;
}

/**
 * Core's prompt attachments, bound to the calling component, speaking through the nearest
 * `AiProvider`; a failure in a list the owner holds is heard as the owner reports it.
 */
export function usePromptAttachments(
  options: UsePromptAttachmentsOptions,
): PromptAttachmentsController {
  const generatedId = useId("prompt-attachments");
  const ai = usePromptAiOptions();
  const latest = useLatest(options);
  useOwnerHeldDiagnostics("PromptAttachments", options, [["attachments", "onAttachmentsChange"]]);
  const [controller] = useCoreController(() =>
    createPromptAttachmentsController({
      ...ai,
      id: options.id ?? generatedId,
      defaultAttachments: options.defaultAttachments,
      accept: () => latest.current.accept,
      maxSize: () => latest.current.maxSize,
      maxFiles: () => latest.current.maxFiles,
      multiple: () => latest.current.multiple ?? true,
      disabled: () => latest.current.disabled ?? false,
      attachments: () => latest.current.attachments,
      onAttachmentsChange: (next) => latest.current.onAttachmentsChange?.(next),
      onFilesAccepted: (added) => latest.current.onFilesAccepted?.(added),
      onReject: (rejection) => latest.current.onReject?.(rejection),
      onRetry: (id) => latest.current.onRetry?.(id),
    }),
  );
  const held = options.attachments;
  useEffect(() => {
    if (held !== undefined) controller.syncAttachments(held);
  }, [controller, held]);
  return controller;
}
