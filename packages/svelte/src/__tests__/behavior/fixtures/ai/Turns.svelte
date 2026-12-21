<!-- The turns, each a Message given its place, its author, its text and its status. -->
<script lang="ts">
import {
  Message,
  MessageActions,
  MessageAuthor,
  MessageBody,
  MessageStatus,
  StreamingText,
} from "../../../../ai.ts";
import type { Turn } from "./turns.ts";

let { turns, actions = false }: { turns: readonly Turn[]; actions?: boolean } = $props();
</script>

{#each turns as turn, index (turn.id)}
  <Message id={turn.id} {index} role={turn.role} status={turn.status} error={turn.error}>
    <MessageAuthor />
    <MessageBody>
      <StreamingText
        text={turn.text}
        streaming={turn.status === "streaming"}
        markdown={turn.role !== "user"}
      />
    </MessageBody>
    <MessageStatus />
    {#if actions && turn.role === "assistant"}
      <MessageActions>
        <button type="button">Copy message</button>
      </MessageActions>
    {/if}
  </Message>
{/each}
