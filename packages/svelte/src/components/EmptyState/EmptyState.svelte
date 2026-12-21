<!-- Generated from packages/core/src/blueprint/components/empty-state.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 318fb558ae0f20a3 -->
<!--
@component
What a view shows while it has nothing in it: a title, a description, and what to do next (the `action` slot); an `icon` and an `illustration` slot above.
-->
<script lang="ts">
import { semanticPart } from "@weiui/core";
import { type EmptyStateProps } from "./types.ts";

let {
  title,
  description,
  size = "md",
  orientation = "vertical",
  illustration,
  icon,
  action,
  class: className,
  ...rest
}: EmptyStateProps = $props();
</script>

<div
  {...semanticPart("empty-state", "root")}
  {...rest}
  class={[
    "wui-empty-state",
    !(size === "md") && size !== undefined && `wui-empty-state--${size}`,
    (orientation === "horizontal") && "wui-empty-state--horizontal",
    className,
  ]}
>
  {#if illustration !== undefined}
    <div class="wui-empty-state__illustration">
      {@render illustration?.()}
    </div>
  {/if}{#if icon !== undefined}
    <div class="wui-empty-state__icon">
      {@render icon?.()}
    </div>
  {/if}<div class="wui-empty-state__body">
    <h3 class="wui-empty-state__title">
      {title}
    </h3>{#if description !== undefined}
      <p class="wui-empty-state__description">
        {description}
      </p>
    {/if}{#if action !== undefined}
      <div class="wui-empty-state__action">
        {@render action?.()}
      </div>
    {/if}
  </div>
</div>
