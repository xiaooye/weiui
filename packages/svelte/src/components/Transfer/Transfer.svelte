<!-- Generated from packages/core/src/blueprint/components/transfer.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 915affc289a1c03c -->
<script lang="ts">
import {
  announceFormValue,
  type CollectionItem,
  createTransferController,
  fieldValidityProps,
  formFieldInvalid,
  type TransferChangeDetails,
  transferStrings as transferDefaults,
} from "@weiui/core";
import { stringsOf, useConfig } from "../../binding/config.svelte.ts";
import { bindController, ownerModel, partProps, withListener } from "../../binding/core.svelte.ts";
import { useDomProperties, useSync } from "../../binding/page.svelte.ts";
import { FieldContext } from "../Field/context.ts";
import { FormContext } from "../Form/context.ts";
import { TransferContext } from "./context.ts";
import { type TransferProps } from "./types.ts";

let {
  id,
  sourceItems,
  targetItems,
  targetValues = $bindable(),
  defaultTargetValues,
  filter,
  sourceTitle,
  targetTitle,
  name,
  form,
  required = false,
  searchable = false,
  searchPlaceholder,
  onTargetValuesChange,
  class: className,
  ...rest
}: TransferProps = $props();
const env = useConfig();
const generatedId = $props.id();
const fieldContext = FieldContext.optional();
const formContext = FormContext.optional();
let sourceSelectAllElement: HTMLElement | null = $state(null);
let targetSelectAllElement: HTMLElement | null = $state(null);
let formAnchorElement: HTMLElement | null = $state(null);
const targetValuesModel = ownerModel(
  () => targetValues,
  (next) => (targetValues = next),
);
const binding = bindController(() =>
  createTransferController<CollectionItem>({
    id: id ?? generatedId,
    sourceItems: () => sourceItems,
    targetItems: () => targetItems,
    targetValues: () => targetValuesModel.current,
    defaultTargetValues: defaultTargetValues,
    onTargetValuesChange: (next, details) => {
      const value = [...next];
      targetValuesModel.set(value);
      onTargetValuesChange?.(value, details);
    },
    filter: () => filter,
    sourceTitle: () => sourceTitle,
    targetTitle: () => targetTitle,
    locale: () => env().locale,
    strings: () => env().strings?.transfer,
  }),
);
TransferContext.set(binding);
useDomProperties(
  () => sourceSelectAllElement,
  () => ({
    checked: binding.controller.getCheckedState("source") === true,
    indeterminate: binding.controller.getCheckedState("source") === "mixed",
  }),
);
useDomProperties(
  () => targetSelectAllElement,
  () => ({
    checked: binding.controller.getCheckedState("target") === true,
    indeterminate: binding.controller.getCheckedState("target") === "mixed",
  }),
);
useSync(
  () => targetValuesModel.current ?? [...binding.state.targetValues],
  () => announceFormValue(formAnchorElement),
);
</script>

<div
  {...partProps(fieldValidityProps(binding.controller.getRootProps(), fieldContext?.controller, formFieldInvalid(formContext?.controller, name)), rest)}
  class={["wui-transfer", className]}
>
  <div {...partProps(binding.controller.getPanelProps("source"))} class="wui-transfer__list">
    <div class="wui-transfer__header">
      <label class="wui-transfer__header-label">
        <input
          {...partProps(binding.controller.getSelectAllProps("source"))}
          bind:this={sourceSelectAllElement}
          class="wui-transfer__select-all"
        /><span>
          {sourceTitle ?? stringsOf(env, "transfer", transferDefaults).sourceTitle}
        </span>
      </label><span
        style:font-size={"var(--wui-font-size-xs)"}
        style:color={"var(--wui-color-muted-foreground)"}
      >
        {binding.controller.getCount("source")?.checked === undefined || binding.controller.getCount("source")?.shown === undefined ? undefined : `${binding.controller.getCount("source")?.checked}/${binding.controller.getCount("source")?.shown}`}
      </span>
    </div>{#if searchable}
      <div class="wui-transfer__search-wrap">
        <input
          {...partProps(binding.controller.getSearchProps("source"), withListener({ placeholder: searchPlaceholder ?? stringsOf(env, "transfer", transferDefaults).searchPlaceholder }, "oninput", (event: Event) => {
          if (event.defaultPrevented) return;
          binding.controller.setSearch("source", (event.currentTarget as HTMLInputElement).value);
          }))}
          class="wui-transfer__search"
        />
      </div>
    {/if}<div {...partProps(binding.controller.getListProps("source"))} class="wui-transfer__items">
      {#each binding.controller.getItems("source") as sourceItem, sourceIndex (sourceItem?.value)}
        <div
          {...partProps(binding.controller.getItemProps("source", sourceIndex))}
          class="wui-transfer__item"
        >
          <input {...partProps(binding.controller.getItemCheckboxProps("source", sourceIndex))} />{sourceItem?.label}
        </div>
      {/each}
    </div>
  </div><div {...partProps(binding.controller.getControlsProps())} class="wui-transfer__actions">
    <button
      {...partProps(binding.controller.getMoveTriggerProps("source", "all"))}
      class="wui-transfer__move-btn"
    >
      »
    </button><button
      {...partProps(binding.controller.getMoveTriggerProps("source", "checked"))}
      class="wui-transfer__move-btn"
    >
      ›
    </button><button
      {...partProps(binding.controller.getMoveTriggerProps("target", "checked"))}
      class="wui-transfer__move-btn"
    >
      ‹
    </button><button
      {...partProps(binding.controller.getMoveTriggerProps("target", "all"))}
      class="wui-transfer__move-btn"
    >
      «
    </button>
  </div><div {...partProps(binding.controller.getPanelProps("target"))} class="wui-transfer__list">
    <div class="wui-transfer__header">
      <label class="wui-transfer__header-label">
        <input
          {...partProps(binding.controller.getSelectAllProps("target"))}
          bind:this={targetSelectAllElement}
          class="wui-transfer__select-all"
        /><span>
          {targetTitle ?? stringsOf(env, "transfer", transferDefaults).targetTitle}
        </span>
      </label><span
        style:font-size={"var(--wui-font-size-xs)"}
        style:color={"var(--wui-color-muted-foreground)"}
      >
        {binding.controller.getCount("target")?.checked === undefined || binding.controller.getCount("target")?.shown === undefined ? undefined : `${binding.controller.getCount("target")?.checked}/${binding.controller.getCount("target")?.shown}`}
      </span>
    </div>{#if searchable}
      <div class="wui-transfer__search-wrap">
        <input
          {...partProps(binding.controller.getSearchProps("target"), withListener({ placeholder: searchPlaceholder ?? stringsOf(env, "transfer", transferDefaults).searchPlaceholder }, "oninput", (event: Event) => {
          if (event.defaultPrevented) return;
          binding.controller.setSearch("target", (event.currentTarget as HTMLInputElement).value);
          }))}
          class="wui-transfer__search"
        />
      </div>
    {/if}<div {...partProps(binding.controller.getListProps("target"))} class="wui-transfer__items">
      {#each binding.controller.getItems("target") as targetItem, targetIndex (targetItem?.value)}
        <div
          {...partProps(binding.controller.getItemProps("target", targetIndex))}
          class="wui-transfer__item"
        >
          <input {...partProps(binding.controller.getItemCheckboxProps("target", targetIndex))} />{targetItem?.label}
        </div>
      {/each}
    </div>
  </div>{#if name !== undefined}
    {#each (targetValuesModel.current ?? [...binding.state.targetValues]) as entry (entry)}
      <input
        data-wui-component="transfer"
        data-part="hiddenInput"
        type="hidden"
        name={name}
        form={form}
        value={entry}
        disabled={false}
        data-required={required ? "" : undefined}
        aria-hidden="true"
      />
    {/each}
  {/if}<input
    data-wui-component="transfer"
    data-part="hiddenInput"
    data-wui-name={name}
    data-wui-control={binding.controller.getRootProps()?.attributes?.id}
    data-required={required ? "" : undefined}
    type={required ? "text" : "hidden"}
    form={form}
    tabindex="-1"
    aria-hidden="true"
    autocomplete="off"
    required={required}
    disabled={false}
    value={(targetValuesModel.current ?? [...binding.state.targetValues])}
    bind:this={formAnchorElement}
    class={[required && "wui-sr-only"]}
  />
</div>
