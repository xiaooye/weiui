<!-- Generated from packages/core/src/blueprint/components/menu.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 06174e07550c47c4 -->
<script lang="ts">
import { formatShortcut, isShortcutDefinition } from "@weiui/core";
import { untrack } from "svelte";
import { ownerModel, partProps } from "../../binding/core.svelte.ts";
import Glyph from "../../binding/Glyph.svelte";
import { useWeiUI } from "../../binding/provider.svelte.ts";
import { MenuContentItems, MenuContext } from "./context.ts";
import { type MenuCheckboxItemProps } from "./types.ts";

let {
  disabled = false,
  shortcut,
  checked = $bindable(),
  defaultChecked = false,
  onCheckedChange,
  onSelect,
  children,
  class: className,
  ...rest
}: MenuCheckboxItemProps = $props();
const env = useWeiUI();
const root = MenuContext.get("MenuCheckboxItem");
const checkedModel = ownerModel(
  () => checked,
  (next) => (checked = next),
);
let ownChecked = $state(untrack(() => defaultChecked));
const item = MenuContentItems.get("MenuCheckboxItem").register(() => ({ disabled }));
</script>

<div
  {...partProps(root.controller.getItemProps(item.index, { type: "checkbox", checked: (checkedModel.current ?? ownChecked), disabled: disabled, onSelect: () => onSelect?.(), onCheckedChange: (next: boolean) => {
  ownChecked = next;
  checkedModel.set(next);
  onCheckedChange?.(next);
  } }), rest)}
  class={["wui-menu__item", className]}
  {@attach item.attach}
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
            {formatShortcut(shortcut, env.platform(), env.strings("kbd"), env.format())?.text}
          </span><span class="wui-sr-only">
            {formatShortcut(shortcut, env.platform(), env.strings("kbd"), env.format())?.label}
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
