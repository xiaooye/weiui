<!-- Generated from packages/core/src/blueprint/components/app-shell.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 89082574e7081646 -->
<!--
@component
The row over everything but the navigation. A phone has none: a page there draws its own, which scrolls with it.
-->
<script lang="ts">
import { attachment, partProps } from "../../binding/core.svelte.ts";
import { whileOn } from "../../binding/page.svelte.ts";
import { AppShellContext } from "./context.ts";
import { type AppShellBarProps } from "./types.ts";

let { children, child, class: className, ...rest }: AppShellBarProps = $props();
const root = AppShellContext.get("AppShellBar");
let barElement: HTMLElement | null = $state(null);
whileOn(
  () => true,
  () => root.controller.placeBar(barElement),
);
</script>

{#if child}
  {@render child({ props: { ...partProps(root.controller.getBarProps(), rest), ...attachment((element) => {
  barElement = element as HTMLElement;
  return () => {
  barElement = null;
  };
  }), class: ["wui-app-shell__bar", className] } })}
{:else}
  <header
    {...partProps(root.controller.getBarProps(), rest)}
    bind:this={barElement}
    class={["wui-app-shell__bar", className]}
  >
    {@render children?.()}
  </header>
{/if}
