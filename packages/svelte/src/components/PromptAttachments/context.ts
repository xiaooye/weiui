// Generated from packages/core/src/blueprint/components/ai/prompt-attachments.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated 3bb1667a3d644d59
import type {
  PromptAttachment as CorePromptAttachment,
  PromptAttachmentsController,
} from "@weiui/core/ai";
import { type CoreBinding, defineContext } from "../../binding/core.svelte.ts";

/** What PromptAttachments shares with its parts. */
export const PromptAttachmentsContext =
  defineContext<CoreBinding<PromptAttachmentsController>>("PromptAttachments");

/** What PromptAttachment gives the parts inside it. */
export const PromptAttachmentContext = defineContext<{ readonly attachment: CorePromptAttachment }>(
  "PromptAttachment",
);
