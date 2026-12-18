<!-- Generated from packages/core/src/blueprint/components/menu.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 5499f6c2f74533e7 -->
<!--
@component
A group of items, labelled by the MenuLabel inside it.
-->
<script lang="ts">
import { partProps } from "../../binding/core.svelte.ts";
import { MenuContext, MenuGroupContext } from "./context.ts";
import { type MenuGroupProps } from "./types.ts";

let { children, child, class: className, ...rest }: MenuGroupProps = $props();
const partId = $props.id();
const root = MenuContext.get("MenuGroup");
let localKey = $state(partId);
MenuGroupContext.set({
  get key() {
    return localKey;
  },
});
</script>

{#if child}
  {@render child({ props: { ...partProps(root.controller.getGroupProps(localKey), rest), class: [className] } })}
{:else}
  <div {...partProps(root.controller.getGroupProps(localKey), rest)} class={[className]}>
    {@render children?.()}
  </div>
{/if}
