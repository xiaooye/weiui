<!-- Generated from packages/core/src/blueprint/components/playing-mark.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated dc360e906b2b5a75 -->
<!--
@component
Three bars that say this one plays, and stand while it is paused. A drawing alone: the item it is on says so with its `current`.
-->
<script lang="ts">
import { semanticPart } from "@weiui/core";
import { type PlayingMarkProps } from "./types.ts";

let { paused = false, class: className, ...rest }: PlayingMarkProps = $props();
</script>

<span
  {...semanticPart("playing-mark", "root")}
  {...rest}
  data-paused={paused ? "" : undefined}
  aria-hidden="true"
  class={["wui-playing-mark", className]}
>
  <span></span><span></span><span></span>
</span>
