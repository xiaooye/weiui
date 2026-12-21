<!-- Generated from packages/core/src/blueprint/components/divider.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 65d74dfb26e34d8d -->
<!--
@component
A rule between two pieces of content.
-->
<script lang="ts">
import { semanticPart } from "@weiui/core";
import { type DividerProps } from "./types.ts";

let { orientation = "horizontal", class: className, ...rest }: DividerProps = $props();
</script>

<hr
  {...semanticPart("divider", "root")}
  {...rest}
  aria-orientation={orientation}
  class={[
    "wui-divider",
    (orientation === "vertical") && "wui-divider--vertical",
    className,
  ]}
/>
