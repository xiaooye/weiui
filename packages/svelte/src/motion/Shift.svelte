<script lang="ts">
import { watchShift } from "@weiui/core/motion-dom";
import type { Snippet } from "svelte";
import { createAttachmentKey } from "svelte/attachments";
import type { HTMLAttributes } from "svelte/elements";

/*
 * Around one element: as an update moves that element's children, those that stay glide from where
 * they were to where they are now. One on its way goes on from where it is. Nothing moves so under
 * reduced motion.
 */
let {
  children,
  child,
  ...attributes
}: Omit<HTMLAttributes<HTMLDivElement>, "children"> & {
  /** What glides, inside a `div` that takes the other attributes. */
  children?: Snippet;
  /** Renders the consumer's own element in place of the `div`, given the props to spread on it. */
  child?: Snippet<[{ props: Record<string, unknown> }]>;
} = $props();

const attached = { [createAttachmentKey()]: (node: HTMLElement) => watchShift(node) };
</script>

{#if child}
  {@render child({ props: { ...attributes, ...attached } })}
{:else}
  <div {...attributes} {...attached}>
    {@render children?.()}
  </div>
{/if}
