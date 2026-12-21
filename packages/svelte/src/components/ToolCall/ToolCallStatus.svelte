<!-- Generated from packages/core/src/blueprint/components/ai/tool-call.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 5cd9376573cc2bf5 -->
<!--
@component
The status in words, with an icon for the eye only.
-->
<script lang="ts">
import { partProps } from "../../binding/core.svelte.ts";
import { ToolCallContext } from "./context.ts";
import { type ToolCallStatusProps } from "./types.ts";

let { class: className, ...rest }: ToolCallStatusProps = $props();
const root = ToolCallContext.get("ToolCallStatus");
</script>

<span {...partProps(root.controller.getStatusProps(), rest)} class={[className]}>
  <span {...partProps(root.controller.getStatusIconProps())}></span>{root.controller.getStatusText()}
</span>
