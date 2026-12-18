<!-- Generated from packages/core/src/blueprint/components/menu.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 08288a45eb09d7e4 -->
<!--
@component
One choice of several: checked while it is the one chosen.
-->
<script lang="ts">
import { formatShortcut, isShortcutDefinition } from "@weiui/core";
import { partProps } from "../../binding/core.svelte.ts";
import { useWeiUI } from "../../binding/provider.svelte.ts";
import { MenuContentItems, MenuContext } from "./context.ts";
import { type MenuRadioItemProps } from "./types.ts";

let {
  disabled = false,
  shortcut,
  value,
  checked = false,
  onSelect,
  children,
  class: className,
  ...rest
}: MenuRadioItemProps = $props();
const env = useWeiUI();
const root = MenuContext.get("MenuRadioItem");
const item = MenuContentItems.get("MenuRadioItem").register(() => ({ disabled }));
</script>

<div
  {...partProps(root.controller.getItemProps(item.index, { type: "radio", checked: checked, disabled: disabled, onSelect: () => onSelect?.(value) }), rest)}
  class={["wui-menu__item", className]}
  {@attach item.attach}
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
          {formatShortcut(shortcut, env.platform(), env.strings("kbd"), env.format())?.text}
        </span><span class="wui-sr-only">
          {formatShortcut(shortcut, env.platform(), env.strings("kbd"), env.format())?.label}
        </span>
      {:else}
        {shortcut}
      {/if}
    </span>
  {/if}
</div>
