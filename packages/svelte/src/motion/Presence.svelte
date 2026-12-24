<script lang="ts">
import { createPresenceMotion, type PresenceMotionOptions } from "@weiui/core/motion-dom";
import { onDestroy, type Snippet } from "svelte";
import { createAttachmentKey } from "svelte/attachments";
import type { HTMLAttributes } from "svelte/elements";

let {
  present,
  children,
  child,
  mode,
  preset,
  direction,
  speed,
  easing,
  startDelay,
  source,
  appear = false,
  returnFocus,
  onExitComplete,
  ...attributes
}: PresenceMotionOptions &
  Omit<HTMLAttributes<HTMLDivElement>, "children"> & {
    present: boolean;
    /** The content, inside a `div` that takes the other attributes. */
    children?: Snippet;
    /**
     * Renders the consumer's own element in place of the `div`, given the props to spread on it.
     */
    child?: Snippet<[{ props: Record<string, unknown> }]>;
    onExitComplete?: () => void;
  } = $props();

let retained = $state(false);
let element = $state<HTMLElement | undefined>();
let target: HTMLElement | undefined;
let motion: ReturnType<typeof createPresenceMotion> | undefined;
let first = true;

// One key for the component's life: a new one would detach the element on every attribute change.
const attached = {
  [createAttachmentKey()]: (node: HTMLElement) => {
    element = node;
    return () => {
      if (element === node) element = undefined;
    };
  },
};

$effect(() => {
  const initial = first;
  first = false;
  if (target !== element) {
    motion?.destroy();
    target = element;
    motion = element
      ? createPresenceMotion(element, () => {
          if (present) return;
          retained = false;
          onExitComplete?.();
        })
      : undefined;
  }
  if (present) retained = true;
  if (motion)
    motion.update(present, {
      mode,
      preset,
      direction,
      speed,
      easing,
      startDelay,
      source,
      returnFocus,
      appear: appear || !initial,
    });
  else if (!present && retained) {
    retained = false;
    onExitComplete?.();
  }
});

onDestroy(() => motion?.destroy());
</script>

{#if present || retained}
  {#if child}
    {@render child({ props: { ...attributes, ...attached } })}
  {:else}
    <div {...attributes} bind:this={element}>
      {@render children?.()}
    </div>
  {/if}
{/if}
