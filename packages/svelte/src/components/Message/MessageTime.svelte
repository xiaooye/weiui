<!-- Generated from packages/core/src/blueprint/components/ai/message.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated a8db13b22be2b02d -->
<!--
@component
When it was written; the text is the consumer's.
-->
<script lang="ts">
import { partProps } from "../../binding/core.svelte.ts";
import { MessageContext } from "./context.ts";
import { type MessageTimeProps } from "./types.ts";

let { dateTime, children, child, class: className, ...rest }: MessageTimeProps = $props();
const root = MessageContext.get("MessageTime");
</script>

{#if child}
  {@render child({ props: { ...partProps(root.controller.getTimeProps(dateTime), rest), class: [className] } })}
{:else}
  <time {...partProps(root.controller.getTimeProps(dateTime), rest)} class={[className]}>
    {@render children?.()}
  </time>
{/if}
