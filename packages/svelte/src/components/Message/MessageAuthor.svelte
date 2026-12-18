<!-- Generated from packages/core/src/blueprint/components/ai/message.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 9d056fb8a96d0ee9 -->
<!--
@component
The author's name, the message's name: "You" or "Assistant" by role when none is given.
-->
<script lang="ts">
import { partProps } from "../../binding/core.svelte.ts";
import { MessageContext } from "./context.ts";
import { type MessageAuthorProps } from "./types.ts";

let { children, class: className, ...rest }: MessageAuthorProps = $props();
const root = MessageContext.get("MessageAuthor");
</script>

<div {...partProps(root.controller.getAuthorProps(), rest)} class={[className]}>
  {#if children}
    {@render children()}
  {:else}
    {root.controller.getAuthorName()}
  {/if}
</div>
