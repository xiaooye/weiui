<!-- Generated from packages/core/src/blueprint/components/ai/prompt-input.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 1ce7a5dbe836ec96 -->
<!--
@component
Its `submit` listener (`@submit`) is handed the text and `{ attachments }`; its answer `false` vetoes the send, and a promise that rejects or resolves to `false` gives the text back.
-->
<script lang="ts">
import { createPromptInputController, type PromptSubmitDetails } from "@weiui/core/ai";
import { useConfig, useReducedMotion } from "../../binding/config.svelte.ts";
import { bindController, ownerModel, partProps } from "../../binding/core.svelte.ts";
import { PromptAttachmentsContext } from "../PromptAttachments/context.ts";
import { PromptTriggerContext } from "../PromptTrigger/context.ts";
import { PromptInputContext } from "./context.ts";
import { type PromptInputProps } from "./types.ts";

let {
  id,
  value = $bindable(),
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
  children,
  child,
  class: className,
  ...rest
}: PromptInputProps = $props();
const env = useConfig();
const envReducedMotion = useReducedMotion();
const generatedId = $props.id();
const promptAttachmentsContext = PromptAttachmentsContext.optional();
const promptTriggerContext = PromptTriggerContext.optional();
const valueModel = ownerModel(
  () => value,
  (next) => (value = next),
);
const binding = bindController(() =>
  createPromptInputController({
    id: id ?? generatedId,
    value: () => valueModel.current,
    defaultValue: defaultValue,
    onValueChange: (next) => {
      const value = next;
      valueModel.set(value);
      onValueChange?.(value);
    },
    label: () => label,
    onSubmit: (value: string, details: PromptSubmitDetails) => onSubmit(value, details),
    onStop: () => onStop?.(),
    streaming: () => streaming,
    submitWhileStreaming: () => submitWhileStreaming,
    submitKey: () => submitKey,
    attached: () => attached,
    attachmentsPending: () => attachmentsPending,
    minRows: () => minRows,
    maxRows: () => maxRows,
    maxLength: () => maxLength,
    disabled: () => disabled,
    clearOnSubmit: () => clearOnSubmit,
    attachments: () => promptAttachmentsContext?.controller,
    trigger: () => promptTriggerContext?.controller,
    strings: () => env().strings?.ai,
    locale: () => env().locale,
    announcer: env().announcer,
    reducedMotion: () => envReducedMotion(),
  }),
);
PromptInputContext.set(binding);
</script>

{#if child}
  {@render child({ props: { ...partProps(binding.controller.getRootProps(), rest), class: [className] } })}
{:else}
  <form {...partProps(binding.controller.getRootProps(), rest)} class={[className]}>
    {@render children?.()}
  </form>
{/if}
