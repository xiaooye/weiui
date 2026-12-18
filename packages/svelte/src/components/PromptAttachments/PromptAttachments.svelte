<!-- Generated from packages/core/src/blueprint/components/ai/prompt-attachments.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 011d54fb324b783d -->
<!--
@component
Place it around a PromptInput, with the attachments' parts inside the prompt. It renders no element of its own.
-->
<script lang="ts">
import { type FileRejection } from "@weiui/core";
import {
  type PromptAttachment as CorePromptAttachment,
  createPromptAttachmentsController,
} from "@weiui/core/ai";
import { bindController, ownerModel } from "../../binding/core.svelte.ts";
import { useSync } from "../../binding/page.svelte.ts";
import { useWeiUI } from "../../binding/provider.svelte.ts";
import { PromptAttachmentsContext } from "./context.ts";
import { type PromptAttachmentsProps } from "./types.ts";

let {
  id,
  accept,
  maxSize,
  maxFiles,
  multiple = true,
  disabled = false,
  attachments = $bindable(),
  defaultAttachments,
  onAttachmentsChange,
  onFilesAccepted,
  onReject,
  onRetry,
  children,
}: PromptAttachmentsProps = $props();
const env = useWeiUI();
const generatedId = $props.id();
const attachmentsModel = ownerModel(
  () => attachments,
  (next) => (attachments = next),
);
const binding = bindController(() =>
  createPromptAttachmentsController({
    id: id ?? generatedId,
    accept: () => accept,
    maxSize: () => maxSize,
    maxFiles: () => maxFiles,
    multiple: () => multiple,
    disabled: () => disabled,
    attachments: () => attachmentsModel.current,
    defaultAttachments: defaultAttachments,
    onAttachmentsChange: (next) => {
      const value = [...next];
      attachmentsModel.set(value);
      onAttachmentsChange?.(value);
    },
    onFilesAccepted:
      onFilesAccepted !== undefined
        ? (added: readonly CorePromptAttachment[]) => onFilesAccepted?.(added)
        : undefined,
    onReject:
      onReject !== undefined ? (rejection: FileRejection) => onReject?.(rejection) : undefined,
    onRetry: onRetry !== undefined ? (id: string) => onRetry?.(id) : undefined,
    strings: () => env.strings("ai"),
    locale: () => env.locale(),
    announcer: env.announcer(),
    reducedMotion: () => env.reducedMotion(),
  }),
);
PromptAttachmentsContext.set(binding);
useSync(
  () => attachments,
  () => (attachments !== undefined ? binding.controller.syncAttachments(attachments) : undefined),
);
</script>

{@render children?.()}
