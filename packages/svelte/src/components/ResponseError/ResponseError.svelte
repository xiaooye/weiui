<!-- Generated from packages/core/src/blueprint/components/ai/response-error.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 707d9e6f43dccee8 -->
<script lang="ts">
import { createResponseErrorController } from "@weiui/core/ai";
import { useConfig, useReducedMotion } from "../../binding/config.svelte.ts";
import { bindController, ownerModel, partProps } from "../../binding/core.svelte.ts";
import { onPage, useSync } from "../../binding/page.svelte.ts";
import { ResponseErrorContext } from "./context.ts";
import ResponseErrorDetails from "./ResponseErrorDetails.svelte";
import ResponseErrorRetry from "./ResponseErrorRetry.svelte";
import { type ResponseErrorProps } from "./types.ts";

let {
  id,
  title,
  message,
  details,
  retryable = true,
  retrying = false,
  announce = false,
  open = $bindable(),
  defaultOpen = false,
  headingLevel = 3,
  onOpenChange,
  onRetry,
  children,
  class: className,
  ...rest
}: ResponseErrorProps = $props();
const env = useConfig();
const envReducedMotion = useReducedMotion();
const generatedId = $props.id();
const openModel = ownerModel(
  () => open,
  (next) => (open = next),
);
const binding = bindController(() =>
  createResponseErrorController({
    id: id ?? generatedId,
    title: () => title,
    message: () => message,
    details: () => details,
    retryable: () => retryable,
    retrying: () => retrying,
    onRetry: onRetry !== undefined ? () => onRetry?.() : undefined,
    announce: () => announce,
    open: () => openModel.current,
    defaultOpen: defaultOpen,
    onOpenChange: (next) => {
      const value = next;
      openModel.set(value);
      onOpenChange?.(value);
    },
    closedContent: "unmounted",
    strings: () => env().strings?.ai,
    locale: () => env().locale,
    announcer: env().announcer,
    reducedMotion: () => envReducedMotion(),
  }),
);
ResponseErrorContext.set(binding);
useSync(
  () => retrying,
  (value) => binding.controller.syncRetrying(value),
);
onPage(() => {
  binding.controller.appear();
});
</script>

<div {...partProps(binding.controller.getRootProps(), rest)} class={[className]}>
  <svelte:element this={`h${headingLevel}`} {...partProps(binding.controller.getTitleProps())}>
    {binding.controller.getTitle()}
  </svelte:element>{#if message !== undefined}
    <p {...partProps(binding.controller.getMessageProps())}>
      {message}
    </p>
  {/if}{#if children}
    {@render children()}
  {:else}
    {#if details !== undefined}
      <ResponseErrorDetails>
        {details}
      </ResponseErrorDetails>
    {/if}<ResponseErrorRetry />
  {/if}
</div>
