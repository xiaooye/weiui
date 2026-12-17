<script lang="ts">
import type { MenuItemOptions } from "@weiui/core";
import { menuContext } from "./context.ts";
import type { MenuCheckboxItemProps } from "./types.ts";

// What `MenuItem` and `MenuCheckboxItem` render: an item, checkable with `checkbox`.
let {
  onSelect,
  disabled = false,
  shortcut,
  checked = $bindable(),
  onCheckedChange,
  checkbox = false,
  class: className,
  children,
  ...rest
}: MenuCheckboxItemProps & { checkbox?: boolean } = $props();

const menu = menuContext.get("MenuItem");
const provisional = menu.claimIndex();
let element: HTMLDivElement | undefined = $state();
const index = $derived.by(() => {
  const found = element ? menu.items.indexOf(element) : -1;
  return found < 0 ? provisional : found;
});

$effect(() => {
  if (element) return menu.addItem(element, () => disabled);
});

const options = $derived<MenuItemOptions>(
  checkbox
    ? {
        type: "checkbox",
        checked: checked ?? false,
        disabled,
        onSelect,
        onCheckedChange: (next) => {
          checked = next;
          onCheckedChange?.(next);
        },
      }
    : { disabled, onSelect },
);
const item = $derived(menu.part((c) => c.getItemProps(index, options), rest));
</script>

<div bind:this={element} {...item} class={["wui-menu__item", className]}>
  {#if checkbox}
    <span {...menu.part((c) => c.getItemIndicatorProps(checked ?? false))} class="wui-menu__indicator">
      {checked ? "✓" : ""}
    </span>
  {/if}
  <span class="wui-menu__label">{@render children?.()}</span>
  {#if shortcut}<span class="wui-menu__shortcut">{shortcut}</span>{/if}
</div>
