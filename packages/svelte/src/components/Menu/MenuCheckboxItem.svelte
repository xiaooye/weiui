<!-- Generated from packages/core/src/blueprint/components/menu.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated d0e9139e676b0f81 -->
<script lang="ts">
import {
  formatFor,
  formatShortcut,
  isShortcutDefinition,
  kbdStrings as kbdDefaults,
} from "@weiui/core";
import { untrack } from "svelte";
import { stringsOf, useConfig, usePlatform } from "../../binding/config.svelte.ts";
import { ownerModel, partProps } from "../../binding/core.svelte.ts";
import { diagnosed } from "../../binding/diagnostics.svelte.ts";
import Glyph from "../../binding/Glyph.svelte";
import { MenuContentItems, MenuContext } from "./context.ts";
import { type MenuCheckboxItemProps } from "./types.ts";

let {
  disabled = false,
  closeOnSelect = true,
  shortcut,
  checked = $bindable(),
  defaultChecked = false,
  onCheckedChange,
  onSelect,
  children,
  class: className,
  ...rest
}: MenuCheckboxItemProps = $props();
const env = useConfig();
const envPlatform = usePlatform();
const root = MenuContext.get("MenuCheckboxItem");
const checkedModel = ownerModel(
  () => checked,
  (next) => (checked = next),
);
let ownChecked = $state(untrack(() => defaultChecked));
const item = MenuContentItems.get("MenuCheckboxItem").register(() => ({ disabled }));
</script>

<div
  {...partProps(root.controller.getItemProps(item.index, { type: "checkbox", checked: (checkedModel.current ?? ownChecked), disabled: disabled, closeOnSelect: closeOnSelect, onSelect: () => onSelect?.(), onCheckedChange: (next: boolean) => {
  ownChecked = next;
  checkedModel.set(next);
  onCheckedChange?.(next);
  } }), rest)}
  class={["wui-menu__item", className]}
  {@attach item.attach}
  {@attach diagnosed({"name":"MenuCheckboxItem","visible":"MenuCheckboxItem"})}
>
  <span
    {...partProps(root.controller.getItemIndicatorProps((checkedModel.current ?? ownChecked)))}
    class="wui-menu__indicator"
  >
    {#if (checkedModel.current ?? ownChecked)}
      <Glyph name="check" />
    {/if}
  </span>{#if shortcut !== undefined}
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
