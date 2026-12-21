<!-- Generated from packages/core/src/blueprint/components/ai/message.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated f6f8dbb9ab7a5713 -->
<!--
@component
The message's content: its children, then its `parts`. A text part renders through StreamingText (Markdown unless the user wrote it); every other part through the `part` slot (`{ part, index }`).
-->
<script lang="ts">
import { partProps } from "../../binding/core.svelte.ts";
import StreamingText from "../StreamingText/StreamingText.svelte";
import { MessageContext } from "./context.ts";
import { type MessageBodyProps } from "./types.ts";

let { parts, children, part, class: className, ...rest }: MessageBodyProps = $props();
const root = MessageContext.get("MessageBody");
</script>

<div {...partProps(root.controller.getBodyProps(), rest)} class={[className]}>
  {@render children?.()}{#if parts !== undefined}
    {#each parts as entry, at (entry?.type === undefined || at === undefined ? undefined : `${entry?.type}:${at}`)}
      {#if part}
        {@render part({ part: entry, index: at })}
      {:else}
        {#if entry?.type === "text"}
          <StreamingText text={entry?.text} streaming={entry?.state === "streaming"} citations={entry?.citations} markdown={!(root.role === "user")} />
        {/if}
      {/if}
    {/each}
  {/if}
</div>
