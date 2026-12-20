<!-- Generated from packages/core/src/blueprint/components/ai/prompt-input.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated e25ec78059b60394 -->
<!--
@component
Send, and Stop while a response streams: named "Send message" or "Stop response" whatever its content (an icon).
-->
<script lang="ts">
import { partProps } from "../../binding/core.svelte.ts";
import { diagnosed } from "../../binding/diagnostics.svelte.ts";
import Glyph from "../../binding/Glyph.svelte";
import { PromptInputContext } from "./context.ts";
import { type PromptInputSubmitProps } from "./types.ts";

let { children, class: className, ...rest }: PromptInputSubmitProps = $props();
const root = PromptInputContext.get("PromptInputSubmit");
</script>

<button
  {...partProps(root.controller.getSubmitProps(), rest)}
  class={[className]}
  {@attach diagnosed({"name":"PromptInputSubmit","visible":"PromptInputSubmit"})}
>
  {#if children}
    {@render children()}
  {:else}
    {#if root.controller.getSubmitState() === "streaming"}
      <Glyph name="stop" />
    {:else}
      <Glyph name="send" />
    {/if}
  {/if}
</button>
