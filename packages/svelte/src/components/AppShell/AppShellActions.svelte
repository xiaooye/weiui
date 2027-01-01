<!-- Generated from packages/core/src/blueprint/components/app-shell.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 98a02c4c8e15a0ee -->
<!--
@component
What can be done with what is open: it takes the place of a phone's navigation while it is on the page, and shows nowhere else. Over a `full` pane it comes and goes with the pane's bar; `showDock()` brings both.
-->
<script lang="ts">
import { attachment, partProps } from "../../binding/core.svelte.ts";
import { whileOn } from "../../binding/page.svelte.ts";
import { AppShellContext } from "./context.ts";
import { type AppShellActionsProps } from "./types.ts";

let { children, child, class: className, ...rest }: AppShellActionsProps = $props();
const root = AppShellContext.get("AppShellActions");
let actionsElement: HTMLElement | null = $state(null);
whileOn(
  () => true,
  () => root.controller.placeActions(actionsElement),
);
</script>

{#if child}
  {@render child({ props: { ...partProps(root.controller.getActionsProps(), rest), ...attachment((element) => {
  actionsElement = element as HTMLElement;
  return () => {
  actionsElement = null;
  };
  }), class: ["wui-app-shell__actions", className] } })}
{:else}
  <section
    {...partProps(root.controller.getActionsProps(), rest)}
    bind:this={actionsElement}
    class={["wui-app-shell__actions", className]}
  >
    {@render children?.()}
  </section>
{/if}
