<!-- Generated from packages/core/src/blueprint/components/app-bar.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 9c81a3497bf4e814 -->
<!--
@component
A page of its navigation, as a button.
-->
<script lang="ts">
import { type AppBarLinkProps } from "./types.ts";

let { active = false, children, child, class: className, ...rest }: AppBarLinkProps = $props();
</script>

{#if child}
  {@render child({ props: { ...rest, "data-active": active ? "" : undefined, "aria-current": active ? "page" : undefined, class: ["wui-app-bar__link", className] } })}
{:else}
  <button
    type="button"
    {...rest}
    data-active={active ? "" : undefined}
    aria-current={active ? "page" : undefined}
    class={["wui-app-bar__link", className]}
  >
    {@render children?.()}
  </button>
{/if}
