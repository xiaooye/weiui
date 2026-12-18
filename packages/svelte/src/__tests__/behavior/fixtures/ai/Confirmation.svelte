<!-- A confirmation the owner answers a second after a choice is made, with the status it asked for. -->
<script lang="ts">
import type { ConfirmationStatus } from "@weiui/core/ai";
import { AiProvider, Confirmation } from "../../../../ai.ts";

interface Props {
  title?: string;
  description?: string;
  /** Shown at once, its arguments streaming, with "Finish arguments" instead of "Ask". */
  streamingFirst?: boolean;
  /** More props for the Confirmation (`focusOnAppear`, `destructive`, …). */
  more?: Record<string, unknown>;
}

let {
  title = "Send the email",
  description = "To the whole team.",
  streamingFirst = false,
  more = {},
}: Props = $props();

let shown = $state(streamingFirst);
let streaming = $state(streamingFirst);
let status: ConfirmationStatus = $state("pending");
// The owner acts on a choice, then answers: a second later.
const answer = (next: ConfirmationStatus) => {
  setTimeout(() => {
    status = next;
  }, 1000);
};
</script>

<AiProvider>
  {#if streamingFirst}
    <button type="button" onclick={() => (streaming = false)}>Finish arguments</button>
  {:else}
    <button type="button" onclick={() => (shown = true)}>Ask</button>
  {/if}
  {#if shown}
    <Confirmation
      {title}
      {description}
      {status}
      {streaming}
      {...more}
      onApprove={() => answer("approved")}
      onDeny={() => answer("denied")}
      onEdit={() => answer("edited")}
    >
      {#snippet details()}<label><input type="checkbox" /> Always allow</label>{/snippet}
    </Confirmation>
  {/if}
</AiProvider>
