<!-- Generated from packages/core/src/blueprint/components/app-shell.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 09f5de3579f784fd -->
<!--
@component
The navigation of the application: a rail beside the content, with its words beside the icons on a wide screen, or the bottom row of a phone's dock.
-->
<script lang="ts">
import { partProps } from "../../binding/core.svelte.ts";
import { whileOn } from "../../binding/page.svelte.ts";
import { AppShellContext } from "./context.ts";
import { type AppShellNavProps } from "./types.ts";

let { children, pinned, class: className, ...rest }: AppShellNavProps = $props();
const root = AppShellContext.get("AppShellNav");
let navElement: HTMLElement | null = $state(null);
whileOn(
  () => true,
  () => root.controller.placeNav(navElement),
);
</script>

<nav
  {...partProps(root.controller.getNavProps(), rest)}
  bind:this={navElement}
  class={["wui-app-shell__nav", className]}
>
  <div {...partProps(root.controller.getNavItemsProps())} class="wui-app-shell__nav-items">
    {@render children?.()}
  </div>{#if pinned !== undefined}
    <div {...partProps(root.controller.getNavPinnedProps())} class="wui-app-shell__nav-pinned">
      {@render pinned?.()}
    </div>
  {/if}
</nav>
