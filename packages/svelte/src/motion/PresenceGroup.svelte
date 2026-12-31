<!--
@component
Presence for each of `items`: one that is no longer among them stays, drawn from the item as it last
was and inert, until it has left. `children` draws one item, as one element that `props` is spread on.
-->
<script lang="ts" generics="T">
import {
  type MotionOptions,
  motionStagger,
  type PresenceEntry,
  presenceEntries,
} from "@weiui/core/motion";
import { onMount, type Snippet } from "svelte";
import Presence from "./Presence.svelte";

let {
  items,
  getKey = (_, index) => index,
  appear = false,
  stagger,
  children,
  ...motion
}: Omit<MotionOptions, "startDelay"> & {
  /** What is there: a list's items, or one or none for what comes and goes. */
  items: readonly T[];
  /** What tells an item from the others as the list changes. @default its place */
  getKey?: (item: T, index: number) => PropertyKey;
  /** Also those there when the group is first shown, not only what comes later. */
  appear?: boolean;
  /** Milliseconds between one that comes and the next, for the first few that come together. */
  stagger?: number;
  children: Snippet<[{ item: T; index: number; props: Record<string, unknown> }]>;
} = $props();

let mounted = false;
let shown: PresenceEntry<T>[] = [];
let left = $state(0);
onMount(() => {
  mounted = true;
});

const entries = $derived.by(() => {
  void left;
  shown = presenceEntries(shown, items, getKey);
  let coming = 0;
  return shown.map((entry) => {
    const comes = entry.fresh && (mounted || appear);
    const delay = comes && stagger ? motionStagger(coming++, stagger) : undefined;
    return { ...entry, appear: comes && delay !== null, startDelay: delay ?? undefined };
  });
});
const gone = (key: PropertyKey) => {
  shown = shown.filter((entry) => entry.present || entry.key !== key);
  left++;
};
</script>

{#each entries as entry (entry.key)}
  <Presence
    {...motion}
    present={entry.present}
    appear={entry.appear}
    startDelay={entry.startDelay}
    onExitComplete={() => gone(entry.key)}
  >
    {#snippet child({ props })}
      {@render children({ item: entry.item, index: entry.index, props })}
    {/snippet}
  </Presence>
{/each}
