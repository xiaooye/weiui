<!-- Generated from packages/core/src/blueprint/components/label.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 8d0b6783d185ea91 -->
<!--
@component
A control's visible label.
-->
<script lang="ts">
import { semanticPart } from "@weiui/core";
import { type LabelProps } from "./types.ts";

let {
  required = false,
  size = "md",
  disabled = false,
  children,
  class: className,
  ...rest
}: LabelProps = $props();
</script>

<label
  {...semanticPart("label", "root")}
  {...rest}
  data-disabled={disabled ? "" : undefined}
  class={[
    "wui-label",
    !(size === "md") && size !== undefined && `wui-label--${size}`,
    disabled && "wui-label--disabled",
    className,
  ]}
>
  {@render children?.()}{#if required}
    <span aria-hidden="true" class="wui-label__required">
      *
    </span>
  {/if}
</label>
