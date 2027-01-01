<!-- Generated from packages/core/src/blueprint/components/app-shell.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 1baaf603edea56d5 -->
<!--
@component
Some of the places under one name, which shows in a column.
-->
<script lang="ts">
import { partProps } from "../../binding/core.svelte.ts";
import { AppShellContext } from "./context.ts";
import { type AppShellIndexGroupProps } from "./types.ts";

let { label, children, class: className, ...rest }: AppShellIndexGroupProps = $props();
const root = AppShellContext.get("AppShellIndexGroup");
</script>

<div
  {...partProps(root.controller.getIndexGroupProps(label), rest)}
  class={["wui-app-shell__index-group", className]}
>
  {#if label !== undefined}
    <div aria-hidden="true" class="wui-app-shell__index-group-label">
      {label}
    </div>
  {/if}{@render children?.()}
</div>
