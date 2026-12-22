<script lang="ts">
import { createPresenceMotion, type PresenceMotionOptions } from "@weiui/core/motion-dom";
import { onDestroy, type Snippet } from "svelte";
import type { HTMLAttributes } from "svelte/elements";

let {
  present,
  children,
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
    children?: Snippet;
    onExitComplete?: () => void;
  } = $props();

let retained = $state(false);
let element = $state<HTMLDivElement | undefined>();
let target: HTMLDivElement | undefined;
let motion: ReturnType<typeof createPresenceMotion> | undefined;
let first = true;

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
  motion?.update(present, {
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
});

onDestroy(() => motion?.destroy());
</script>

{#if present || retained}
  <div {...attributes} bind:this={element}>
    {@render children?.()}
  </div>
{/if}
