<!-- Generated from packages/core/src/blueprint/components/ai/response-error.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 68aa974b0d905ea2 -->
<!--
@component
A "Details" disclosure over the technical details (its content), shown as text.
-->
<script lang="ts">
import { partProps } from "../../binding/core.svelte.ts";
import { ResponseErrorContext } from "./context.ts";
import { type ResponseErrorDetailsProps } from "./types.ts";

let { children, class: className, style, ...rest }: ResponseErrorDetailsProps = $props();
const root = ResponseErrorContext.get("ResponseErrorDetails");
let detailsElement: HTMLElement | null = $state(null);
</script>

<button {...partProps(root.controller.getDetailsTriggerProps(), { style })} class={[className]}>
  {root.controller.getDetailsLabel()}
</button>{#if root.controller.isOpen()}
  <pre
    {...partProps(root.controller.getDetailsProps(), { ...rest, style })}
    bind:this={detailsElement}
    class={[className]}
  >{@render children?.()}</pre>
{/if}
