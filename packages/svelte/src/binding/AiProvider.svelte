<!--
@component
The AI components' provider: their strings (`strings`: any entries of the AI group, over the outer
provider's), how much of a response is spoken, and the announcer they speak through — made here
when no provider is above it, and its live regions rendered.
-->
<script lang="ts">
import type { AiStrings, AnnounceMode, Announcer } from "@weiui/core/ai";
import type { Snippet } from "svelte";
import LiveRegions from "./LiveRegions.svelte";
import { provide } from "./provider.svelte.ts";

interface Props {
  /** Entries of the AI strings group, over the outer provider's (or the English defaults). */
  strings?: Partial<AiStrings>;
  /** How much of an AI response is spoken. Default: the outer provider's, else "status". */
  announce?: AnnounceMode;
  /** An announcer of the owner's; without one, the outermost provider's. */
  announcer?: Announcer;
  children?: Snippet;
}

let { strings, announce, announcer, children }: Props = $props();

const speaker = provide(
  () => ({ announce, announcer }),
  () => undefined,
  () => strings,
);
</script>

{@render children?.()}{#if speaker}
  <LiveRegions announcer={speaker} />
{/if}
