<!-- Generated from packages/core/src/blueprint/components/menu.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 61a97c266f56b4dc -->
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
  dim = false,
  description,
  closeOnSelect = true,
  shortcut,
  color: explicitColor,
  onSelect,
  icon,
  children,
  class: className,
  ...rest
}: MenuItemProps = $props();
const env = useConfig();
const envPlatform = usePlatform();
const color = $derived(
  explicitColor === undefined ? (env().defaults?.MenuItem?.color ?? "default") : explicitColor,
);
const root = MenuContext.get("MenuItem");
const item = MenuContentItems.get("MenuItem").register(() => ({ disabled }));
/** The classes of its variants, by prop and value. */
const variants = { color: { default: "", destructive: "wui-menu__item--destructive" } } as const;
</script>

<div
  {...partProps(root.controller.getItemProps(item.index, { disabled: disabled, dim: dim, closeOnSelect: closeOnSelect, onSelect: () => onSelect?.() }), rest)}
  class={["wui-menu__item", variants.color[color], className]}
  {@attach item.attach}
  {@attach diagnosed({"name":"MenuItem","visible":"MenuItem"})}
>
  {#if icon !== undefined}
    <span {...partProps(root.controller.getItemIconProps())} class="wui-menu__icon">
      {@render icon?.()}
    </span>
  {/if}{#if icon !== undefined || (description !== undefined) || (shortcut !== undefined)}
    <span class="wui-menu__label">
      {@render children?.()}{#if description !== undefined}
        <span class="wui-menu__description">
          {description}
        </span>
      {/if}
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
