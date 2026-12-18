<!-- Generated from packages/core/src/blueprint/components/menu.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 23ce081853791058 -->
<script lang="ts">
import { partProps } from "../../binding/core.svelte.ts";
import { MenuContext } from "./context.ts";
import { type MenuSeparatorProps } from "./types.ts";

let { class: className, ...rest }: MenuSeparatorProps = $props();
const root = MenuContext.get("MenuSeparator");
</script>

<div
  {...partProps(root.controller.getSeparatorProps(), rest)}
  class={["wui-menu__separator", className]}
></div>
