<!-- Generated from packages/core/src/blueprint/components/menu.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated dfb27e861f5c030d -->
<!--
@component
Opens the menu where it is asked for: a right click, a long press (520 ms), the context menu key or Shift+F10. A text field in it keeps the browser's own menu. Keep a visible MenuTrigger beside it: not everyone can hold a finger down, or knows to.
-->
<script lang="ts">
import { attachment, partProps } from "../../binding/core.svelte.ts";
import { MenuContext } from "./context.ts";
import { type MenuContextTriggerProps } from "./types.ts";

let { children, child, class: className, ...rest }: MenuContextTriggerProps = $props();
const root = MenuContext.get("MenuContextTrigger");
</script>

{#if child}
  {@render child({ props: { ...partProps(root.controller.getContextTriggerProps(), rest), ...attachment((element) => {
  root.contextTriggerElement = element as HTMLElement;
  return () => {
  root.contextTriggerElement = null;
  };
  }), class: ["wui-menu__context-trigger", className] } })}
{:else}
  <div
    {...partProps(root.controller.getContextTriggerProps(), rest)}
    bind:this={root.contextTriggerElement}
    class={["wui-menu__context-trigger", className]}
  >
    {@render children?.()}
  </div>
{/if}
