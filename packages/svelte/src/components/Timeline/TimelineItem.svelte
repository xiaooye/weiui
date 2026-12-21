<!-- Generated from packages/core/src/blueprint/components/timeline.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 0aef7a66f3c7f70d -->
<!--
@component
One event: its title, a description and a time (props or slots of those names); a `dot` slot replaces the dot.
-->
<script lang="ts">
import { type TimelineItemProps } from "./types.ts";

let {
  title,
  description,
  time,
  color = "default",
  dot,
  children,
  class: className,
  ...rest
}: TimelineItemProps = $props();
</script>

<li
  {...rest}
  data-color={(color === "destructive") ? "danger" : color}
  class={["wui-timeline-item", className]}
>
  <div class="wui-timeline-item__indicator">
    {#if dot !== undefined}
      <div class={["wui-timeline-item__dot", "wui-timeline-item__dot--custom"]}>
        {@render dot?.()}
      </div>
    {:else}
      <div class="wui-timeline-item__dot"></div>
    {/if}<div aria-hidden="true" class="wui-timeline-item__line"></div>
  </div><div class="wui-timeline-item__content">
    <div class="wui-timeline-item__title">
      {#if typeof title === "function"}
        {@render title()}
      {:else}
        {(typeof title === "function" ? undefined : title)}
      {/if}
    </div>{#if typeof description === "function" || ((typeof description === "function" ? undefined : description) !== undefined)}
      <div class="wui-timeline-item__description">
        {#if typeof description === "function"}
          {@render description()}
        {:else}
          {(typeof description === "function" ? undefined : description)}
        {/if}
      </div>
    {/if}{#if typeof time === "function" || ((typeof time === "function" ? undefined : time) !== undefined)}
      <div class="wui-timeline-item__time">
        {#if typeof time === "function"}
          {@render time()}
        {:else}
          {(typeof time === "function" ? undefined : time)}
        {/if}
      </div>
    {/if}{@render children?.()}
  </div>
</li>
