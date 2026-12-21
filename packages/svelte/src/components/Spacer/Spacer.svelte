<!-- Generated from packages/core/src/blueprint/components/spacer.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated c9a4727875561957 -->
<!--
@component
Takes up the free space in a row or column.
-->
<script lang="ts">
import { semanticPart } from "@weiui/core";
import { type SpacerProps } from "./types.ts";

let { class: className, ...rest }: SpacerProps = $props();
</script>

<div
  {...semanticPart("spacer", "root")}
  {...rest}
  aria-hidden="true"
  class={["wui-spacer", className]}
></div>
