<!-- Generated from packages/core/src/blueprint/components/menu.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated d52d7a7b01096d12 -->
<!--
@component
One choice of several: checked while it is the one chosen.
-->
<script lang="ts">
import {
  formatFor,
  formatShortcut,
  isShortcutDefinition,
  kbdStrings as kbdDefaults,
} from "@weiui/core";
import { stringsOf, useConfig, usePlatform } from "../../binding/config.svelte.ts";
import { partProps } from "../../binding/core.svelte.ts";
import { diagnosed, uniqueValue } from "../../binding/diagnostics.svelte.ts";
import { MenuContentItems, MenuContext } from "./context.ts";
import { type MenuRadioItemProps } from "./types.ts";

let {
  disabled = false,
  shortcut,
  value,
  checked = false,
  closeOnSelect = true,
  onSelect,
  children,
  class: className,
  ...rest
}: MenuRadioItemProps = $props();
const env = useConfig();
const envPlatform = usePlatform();
const root = MenuContext.get("MenuRadioItem");
uniqueValue(root, "Menu", "MenuRadioItem", () => value);
const item = MenuContentItems.get("MenuRadioItem").register(() => ({ disabled }));
</script>

<div
  {...partProps(root.controller.getItemProps(item.index, { type: "radio", checked: checked, disabled: disabled, closeOnSelect: closeOnSelect, onSelect: () => onSelect?.(value) }), rest)}
  class={["wui-menu__item", className]}
  {@attach item.attach}
  {@attach diagnosed({"name":"MenuRadioItem","visible":"MenuRadioItem"})}
>
  <span
    {...partProps(root.controller.getItemIndicatorProps(checked))}
    class="wui-menu__indicator"
  >
    {#if checked}
      ●
    {/if}
  </span><span class="wui-menu__label">
    {@render children?.()}
  </span>{#if shortcut !== undefined}
    <span class="wui-menu__shortcut">
      {#if isShortcutDefinition(shortcut)}
        <span aria-hidden="true">
          {formatShortcut(shortcut, envPlatform(), stringsOf(env, "kbd", kbdDefaults), formatFor(env().locale))?.text}
        </span><span class="wui-sr-only">
          {formatShortcut(shortcut, envPlatform(), stringsOf(env, "kbd", kbdDefaults), formatFor(env().locale))?.label}
        </span>
      {:else}
        {shortcut}
      {/if}
    </span>
  {/if}
</div>
