<!-- Generated from packages/core/src/blueprint/components/app-shell.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 90168ad2e5788e86 -->
<!--
@component
One place of the page: a button.
-->
<script lang="ts">
import { partProps, withListener } from "../../binding/core.svelte.ts";
import { AppShellContext, AppShellIndexContext } from "./context.ts";
import { type AppShellIndexItemProps } from "./types.ts";

let {
  value,
  label,
  note,
  tail,
  action,
  current = false,
  onSelect,
  onAction,
  icon,
  class: className,
  ...rest
}: AppShellIndexItemProps = $props();
const root = AppShellContext.get("AppShellIndexItem");
const appShellIndex = AppShellIndexContext.get("AppShellIndexItem");
</script>

<div
  {...partProps(root.controller.getIndexItemProps({ value: value ?? label }), rest)}
  class={[
    "wui-app-shell__index-item",
    current && "wui-app-shell__index-item--current",
    className,
  ]}
>
  <button
    {...partProps(root.controller.getIndexButtonProps({ current: current, onSelect: onSelect !== undefined ? () => onSelect?.(value ?? label) : undefined }))}
    class="wui-app-shell__index-button"
  >
    {#if icon !== undefined}
      <span aria-hidden="true" class="wui-app-shell__index-icon">
        {@render icon?.()}
      </span>
    {/if}<span class="wui-app-shell__index-label">
      {label}{#if note !== undefined}
        {" "}<span class="wui-app-shell__index-note">
          {note}
        </span>
      {/if}
    </span>{#if (tail !== undefined) || (action !== undefined)}
      {#if !((action !== undefined) && (root.controller.getIndexForm(appShellIndex.presentation) === "column"))}
        {" "}<span class="wui-app-shell__index-tail">
          {action ?? tail}
        </span>
      {/if}
    {/if}
  </button>{#if (action !== undefined) && (root.controller.getIndexForm(appShellIndex.presentation) === "column")}
    <button
      {...partProps(root.controller.getIndexActionProps(), withListener({}, "onclick", (event: Event) => {
      if (event.defaultPrevented) return;
      onAction?.(value ?? label);
      }))}
      class="wui-app-shell__index-action"
    >
      {action}
    </button>
  {/if}
</div>
