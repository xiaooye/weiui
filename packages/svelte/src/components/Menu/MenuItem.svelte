<!-- Generated from packages/core/src/blueprint/components/menu.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated f3fa48778586def6 -->
<script lang="ts">
import {
  formatFor,
  formatShortcut,
  isShortcutDefinition,
  kbdStrings as kbdDefaults,
} from "@weiui/core";
import { stringsOf, useConfig, usePlatform } from "../../binding/config.svelte.ts";
import { partProps } from "../../binding/core.svelte.ts";
import { diagnosed } from "../../binding/diagnostics.svelte.ts";
import { MenuContentItems, MenuContext } from "./context.ts";
import { type MenuItemProps } from "./types.ts";

let {
  disabled = false,
  shortcut,
  onSelect,
  children,
  class: className,
  ...rest
}: MenuItemProps = $props();
const env = useConfig();
const envPlatform = usePlatform();
const root = MenuContext.get("MenuItem");
const item = MenuContentItems.get("MenuItem").register(() => ({ disabled }));
</script>

<div
  {...partProps(root.controller.getItemProps(item.index, { disabled: disabled, onSelect: () => onSelect?.() }), rest)}
  class={["wui-menu__item", className]}
  {@attach item.attach}
  {@attach diagnosed({"name":"MenuItem","visible":"MenuItem"})}
>
  {#if shortcut !== undefined}
    <span class="wui-menu__label">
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
  {:else}
    {@render children?.()}
  {/if}
</div>
