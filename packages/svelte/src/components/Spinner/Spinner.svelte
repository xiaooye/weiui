<!-- Generated from packages/core/src/blueprint/components/spinner.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated fcc3531d75da04b1 -->
<!--
@component
Says that something is in progress, and how it is named to a reader.
-->
<script lang="ts">
import { semanticPart } from "@weiui/core";
import { useWeiUI } from "../../binding/provider.svelte.ts";
import { type SpinnerProps } from "./types.ts";

let { size = "md", label, color = "default", class: className, ...rest }: SpinnerProps = $props();
const env = useWeiUI();
</script>

<div
  role="status"
  {...semanticPart("spinner", "root")}
  {...rest}
  aria-label={label ?? env.strings("spinner")?.label}
  class={[
    "wui-spinner",
    !(color === "default") && color !== undefined && `wui-spinner--${color}`,
    className,
  ]}
  style:width={(size === "sm") ? "16px" : ((size === "lg") ? "32px" : "24px")}
  style:height={(size === "sm") ? "16px" : ((size === "lg") ? "32px" : "24px")}
>
  <span class="wui-sr-only">
    {label ?? env.strings("spinner")?.label}
  </span>
</div>
