<!-- Generated from packages/core/src/blueprint/components/speed-dial.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 0238f6c1c79f0b91 -->
<!--
@component
An action: a menu item named by its label, its icon in its default slot.
-->
<script lang="ts">
import { partProps } from "../../binding/core.svelte.ts";
import { SpeedDialContext, SpeedDialMenuItems } from "./context.ts";
import { type SpeedDialActionProps } from "./types.ts";

let { label, children, class: className, ...rest }: SpeedDialActionProps = $props();
const root = SpeedDialContext.get("SpeedDialAction");
const item = SpeedDialMenuItems.get("SpeedDialAction").register(() => ({}), "SpeedDialAction");
</script>

<span class="wui-speed-dial__action-wrap">
  <button
    {...partProps(root.controller.getActionProps(item.index, label), { title: label, ...rest })}
    class={["wui-speed-dial__action", className]}
    {@attach item.attach}
  >
    {@render children?.()}
  </button>
</span>
