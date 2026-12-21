<!-- Generated from packages/core/src/blueprint/components/spinner.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 1a023e965c16fc98 -->
<!--
@component
Says that something is in progress, and how it is named to a reader.
-->
<script lang="ts">
import { semanticPart, spinnerStrings as spinnerDefaults } from "@weiui/core";
import { stringsOf, useConfig } from "../../binding/config.svelte.ts";
import { type SpinnerProps } from "./types.ts";

let { size = "md", label, color = "default", class: className, ...rest }: SpinnerProps = $props();
const env = useConfig();
</script>

<div
  role="status"
  {...semanticPart("spinner", "root")}
  {...rest}
  aria-label={label ?? stringsOf(env, "spinner", spinnerDefaults)?.label}
  class={[
    "wui-spinner",
    !(color === "default") && color !== undefined && `wui-spinner--${color}`,
    className,
  ]}
  style:width={(size === "sm") ? "16px" : ((size === "lg") ? "32px" : "24px")}
  style:height={(size === "sm") ? "16px" : ((size === "lg") ? "32px" : "24px")}
>
  <span class="wui-sr-only">
    {label ?? stringsOf(env, "spinner", spinnerDefaults)?.label}
  </span>
</div>
