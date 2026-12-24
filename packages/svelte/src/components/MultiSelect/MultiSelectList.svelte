<!-- Generated from packages/core/src/blueprint/components/multi-select.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated cfc76ffdf8f6769f -->
<!--
@component
The open list, which the multi-select renders itself: its search field, then the listbox of options.
-->
<script lang="ts">
import { multiSelectStrings as multiSelectDefaults, sayInRegion, showOverlay } from "@weiui/core";
import { stringsOf, useConfig } from "../../binding/config.svelte.ts";
import { partProps, withListener } from "../../binding/core.svelte.ts";
import { diagnosed } from "../../binding/diagnostics.svelte.ts";
import { useOutsidePress, useOverlayLayer, whileOn } from "../../binding/page.svelte.ts";
import Spinner from "../Spinner/Spinner.svelte";
import { MultiSelectContext } from "./context.ts";
import { type MultiSelectListProps } from "./types.ts";

let { class: className, ...rest }: MultiSelectListProps = $props();
const env = useConfig();
const root = MultiSelectContext.get("MultiSelectList");
let dropdownElement: HTMLElement | null = $state(null);
let statusElement: HTMLElement | null = $state(null);
useOutsidePress(
  () => [dropdownElement, root.containerElement],
  root.controller,
  () => root.controller.isOpen(),
  () => root.onInteractOutside,
);
useOverlayLayer(
  () => root.controller.isOpen(),
  () => dropdownElement,
  () => ({
    anchor: root.triggerElement,
    offset: 4,
    matchWidth: true,
    onDismiss: () => root.controller.close(),
  }),
  showOverlay,
);
whileOn(
  () => root.loading,
  () => sayInRegion(statusElement, stringsOf(env, "multiSelect", multiSelectDefaults).loading),
);
</script>

<div
  {...rest}
  bind:this={dropdownElement}
  class={["wui-multi-select__dropdown", className]}
  {@attach diagnosed({"overlay":["MultiSelect"]})}
>
  <input
    {...partProps(root.controller.getInputProps(), withListener({ placeholder: stringsOf(env, "multiSelect", multiSelectDefaults).searchPlaceholder }, "oninput", (event: Event) => {
    if (event.defaultPrevented) return;
    root.controller.setInputValue((event.currentTarget as HTMLInputElement).value);
    }))}
    class="wui-multi-select__search"
  />{#if root.loading}
    <div class="wui-multi-select__loading">
      <span aria-hidden="true">
        <Spinner size="sm" label="" />{stringsOf(env, "multiSelect", multiSelectDefaults).loading}
      </span><span
        {...partProps(root.controller.getLoadingProps())}
        bind:this={statusElement}
        class="wui-sr-only"
      ></span>
    </div>
  {/if}<div
    {...partProps(root.controller.getContentProps(), withListener({ "aria-label": root.label }, "onmousedown", (event: Event) => event.preventDefault()))}
  >
    {#if !root.loading}
      {#if root.selectAll}
        <div
          {...partProps(root.controller.getSelectAllProps())}
          class={["wui-multi-select__option", "wui-multi-select__option--all"]}
        >
          {root.controller.getSelectAllText()}
        </div>
      {/if}{#each root.controller.getGroups() as group (group?.label ?? "__ungrouped")}
        {#if group?.label}
          <div
            {...partProps(root.controller.getGroupLabelProps())}
            class="wui-multi-select__group"
          >
            {group?.label}
          </div>
        {/if}{#each group?.items ?? [] as entry (entry?.item?.value)}
          <div
            {...partProps(root.controller.getItemProps(entry?.index))}
            class="wui-multi-select__option"
          >
            {entry?.item?.label}
          </div>
        {/each}
      {/each}{#if root.controller.canCreate()}
        <div
          {...partProps(root.controller.getCreateProps())}
          class={["wui-multi-select__option", "wui-multi-select__option--create"]}
        >
          {root.controller.getCreateText()}
        </div>
      {/if}
    {/if}
  </div>
</div>
