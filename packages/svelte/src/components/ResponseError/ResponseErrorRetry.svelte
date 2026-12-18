<!-- Generated from packages/core/src/blueprint/components/ai/response-error.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 6cdd7b3596fed360 -->
<!--
@component
Retry: `aria-disabled` and "Retrying" while under way. When it goes while focused (the retry worked), focus moves to the closest message `article`.
-->
<script lang="ts">
import { focusClosestOnRemoval } from "@weiui/core";
import { partProps } from "../../binding/core.svelte.ts";
import { whileOn } from "../../binding/page.svelte.ts";
import { ResponseErrorContext } from "./context.ts";
import { type ResponseErrorRetryProps } from "./types.ts";

let { class: className, ...rest }: ResponseErrorRetryProps = $props();
const root = ResponseErrorContext.get("ResponseErrorRetry");
let retryElement: HTMLElement | null = $state(null);
whileOn(
  () => root.controller.canRetry(),
  () => focusClosestOnRemoval(retryElement, "article"),
);
</script>

{#if root.controller.canRetry()}
  <button
    {...partProps(root.controller.getRetryProps(), rest)}
    bind:this={retryElement}
    class={[className]}
  >
    {root.controller.getRetryLabel()}
  </button>
{/if}
