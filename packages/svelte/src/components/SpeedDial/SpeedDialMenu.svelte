<!-- Generated from packages/core/src/blueprint/components/speed-dial.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 9a031451cabdb4f1 -->
<!--
@component
The menu of actions, shown while the dial is open; the dial renders it.
-->
<script lang="ts">
import { showOverlay, speedDialMenuSide } from "@weiui/core";
import { Collection } from "../../binding/collection.svelte.ts";
import { attachment, partProps } from "../../binding/core.svelte.ts";
import { diagnosed } from "../../binding/diagnostics.svelte.ts";
import { useOutsidePress, useOverlayLayer, whileOn } from "../../binding/page.svelte.ts";
import { SpeedDialContext, SpeedDialMenuItems } from "./context.ts";
import { type SpeedDialMenuProps } from "./types.ts";

let { children, child, class: className, ...rest }: SpeedDialMenuProps = $props();
const root = SpeedDialContext.get("SpeedDialMenu");
let menuElement: HTMLElement | null = $state(null);
const items = new Collection("index", () => {});
SpeedDialMenuItems.set(items);
useOutsidePress(
  () => [menuElement, root.rootElement],
  root.controller,
  () => root.controller.isOpen(),
);
useOverlayLayer(
  () => root.controller.isOpen(),
  () => menuElement,
  () => ({ anchor: root.triggerElement, side: speedDialMenuSide(root.direction), align: "center" }),
  showOverlay,
);
whileOn(
  () => root.controller.isOpen(),
  () => root.controller.menuShown(menuElement),
);
</script>

{#if root.controller.isOpen()}
  {#if child}
    {@render child({ props: { ...partProps(root.controller.getMenuProps(), rest), ...attachment((element) => {
    menuElement = element as HTMLElement;
    return () => {
    menuElement = null;
    };
    }), class: ["wui-speed-dial__menu", className] } })}
  {:else}
    <div
      {...partProps(root.controller.getMenuProps(), rest)}
      bind:this={menuElement}
      class={["wui-speed-dial__menu", className]}
      {@attach diagnosed({"overlay":["SpeedDial"]})}
    >
      {@render children?.()}
    </div>
  {/if}
{/if}
