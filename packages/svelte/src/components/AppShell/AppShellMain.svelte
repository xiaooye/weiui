<!-- Generated from packages/core/src/blueprint/components/app-shell.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated cf46c8335b8aa899 -->
<!--
@component
The content. What scrolls in it ends clear of the dock and of a notice, and of the window's safe areas.
-->
<script lang="ts">
import { attachment, partProps } from "../../binding/core.svelte.ts";
import { whileOn } from "../../binding/page.svelte.ts";
import { AppShellContext } from "./context.ts";
import { type AppShellMainProps } from "./types.ts";

let { children, child, class: className, ...rest }: AppShellMainProps = $props();
const partId = $props.id();
const root = AppShellContext.get("AppShellMain");
let mainElement: HTMLElement | null = $state(null);
let localKey = $state(partId);
whileOn(
  () => true,
  () => root.controller.placeMain(mainElement),
);
</script>

{#if child}
  {@render child({ props: { ...partProps(root.controller.getMainProps(localKey), rest), ...attachment((element) => {
  mainElement = element as HTMLElement;
  return () => {
  mainElement = null;
  };
  }), class: ["wui-app-shell__main", className] } })}
{:else}
  <main
    {...partProps(root.controller.getMainProps(localKey), rest)}
    bind:this={mainElement}
    class={["wui-app-shell__main", className]}
  >
    {@render children?.()}
  </main>
{/if}
