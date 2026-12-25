<!-- Generated from packages/core/src/blueprint/components/app-shell.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 6035a84a9a4f4ecf -->
<!--
@component
What stays at the bottom of the window: the player. A phone's lies over its navigation, and all of it steps aside as the reader scrolls down; a finger that pulls it up asks for all of it (`onExpand`), as a button in it should. `onPull` says how that pull goes, for what is to come up with the finger: its `state` (`move`, `release`, `cancel`), its `progress` from 0 to 1, where letting go opens it, and its `distance` in pixels.
-->
<script lang="ts">
import { attachment, partProps } from "../../binding/core.svelte.ts";
import { useSync } from "../../binding/page.svelte.ts";
import { AppShellContext } from "./context.ts";
import { type AppShellDockProps } from "./types.ts";

let {
  player = false,
  onExpand,
  onPull,
  children,
  child,
  class: className,
  ...rest
}: AppShellDockProps = $props();
const root = AppShellContext.get("AppShellDock");
let dockElement: HTMLElement | null = $state(null);
useSync(
  () => player,
  () =>
    root.controller.placeDock(
      dockElement,
      player,
      () => onExpand?.(),
      () => onPull?.(root.controller.getDockPull()),
    ),
);
</script>

{#if child}
  {@render child({ props: { ...partProps(root.controller.getDockProps(player), rest), ...attachment((element) => {
  dockElement = element as HTMLElement;
  return () => {
  dockElement = null;
  };
  }), class: ["wui-app-shell__dock", className] } })}
{:else}
  <section
    {...partProps(root.controller.getDockProps(player), rest)}
    bind:this={dockElement}
    class={["wui-app-shell__dock", className]}
  >
    {@render children?.()}
  </section>
{/if}
