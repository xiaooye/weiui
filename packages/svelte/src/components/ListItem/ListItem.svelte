<!-- Generated from packages/core/src/blueprint/components/list-item.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated fc2c5dd7b2e2564a -->
<!--
@component
One item: a title that is a link (`href`) or a button (`onSelect`) and takes a press anywhere on the item, and slots around it whose own controls keep theirs.
-->
<script lang="ts">
import {
  arriveAt,
  createListItemController,
  cssLength,
  type ListItemAction,
  listItemStrings as listItemDefaults,
  readDirection,
  spacingInset,
} from "@weiui/core";
import { stringsOf, useConfig } from "../../binding/config.svelte.ts";
import { bindController, partProps } from "../../binding/core.svelte.ts";
import Glyph from "../../binding/Glyph.svelte";
import { whileOn } from "../../binding/page.svelte.ts";
import { ListContext } from "../List/context.ts";
import { ListGroupContext } from "../ListGroup/context.ts";
import { ListItemContext } from "./context.ts";
import { type ListItemProps } from "./types.ts";

let {
  options,
  choice,
  href,
  external,
  checked,
  disabled = false,
  selected = false,
  current = false,
  expanded,
  swipeStart,
  swipeEnd,
  title,
  description,
  value,
  handle = false,
  arrived = false,
  chevron = false,
  titleLines,
  descriptionLines,
  padding,
  read = false,
  unlined = false,
  density,
  status,
  metaWidth,
  trailingWidth,
  variant: explicitVariant,
  color: explicitColor,
  onSelect,
  onCheckedChange,
  onChoiceChange,
  leading,
  meta,
  trailing,
  children,
  class: className,
  ...rest
}: ListItemProps = $props();
const env = useConfig();
const variant = $derived(
  explicitVariant === undefined ? (env().defaults?.ListItem?.variant ?? "row") : explicitVariant,
);
const color = $derived(
  explicitColor === undefined ? (env().defaults?.ListItem?.color ?? "default") : explicitColor,
);
const listContext = ListContext.optional();
const listGroupContext = ListGroupContext.optional();
let elementElement: HTMLElement | null = $state(null);
const binding = bindController(() =>
  createListItemController<ListItemAction<string>>({
    options: () => options,
    choice: () => choice,
    onChoiceChange: (value: string) => onChoiceChange?.(value),
    href: () => href,
    external: () => external,
    onSelect: onSelect !== undefined ? () => onSelect?.() : undefined,
    checked: () => checked,
    onCheckedChange: (checked: boolean) => onCheckedChange?.(checked),
    disabled: () => disabled,
    selected: () => selected,
    current: () => current,
    expanded: () => expanded,
    swipeStart: () => swipeStart,
    swipeEnd: () => swipeEnd,
    direction: readDirection,
  }),
);
ListItemContext.set(binding);
whileOn(
  () => arrived,
  () => arriveAt(elementElement, "center"),
);
whileOn(
  () => selected,
  () => binding.controller.markSelected(elementElement),
);
/** The classes of its variants, by prop and value. */
const variants = {
  variant: {
    row: "wui-list-item--row",
    bare: "wui-list-item--bare",
    cover: "wui-list-item--cover",
  },
  color: { default: "", warning: "wui-list-item--warning" },
} as const;
</script>

<div
  {...partProps(binding.controller.getRootProps(), { role: ((listContext !== undefined) || (listGroupContext?.controller !== undefined)) ? "listitem" : undefined, ...rest })}
  bind:this={elementElement}
  class={[
    "wui-list-item",
    ((density ?? listContext?.density ?? "comfortable") === "dense") && "wui-list-item--dense",
    ((density ?? listContext?.density ?? "comfortable") === "relaxed") && "wui-list-item--relaxed",
    !(binding.controller.getElement() === "div") && "wui-list-item--pressable",
    binding.controller.isSwipeable() && "wui-list-item--swipeable",
    leading !== undefined && "wui-list-item--led",
    (typeof description === "function" || ((typeof description === "function" ? undefined : description) !== undefined)) && "wui-list-item--described",
    (trailing !== undefined && (!meta !== undefined)) && "wui-list-item--control",
    handle && "wui-list-item--handled",
    read && "wui-list-item--read",
    current && "wui-list-item--current",
    unlined && "wui-list-item--unlined",
    (metaWidth !== undefined) && "wui-list-item--meta-width",
    (trailingWidth !== undefined) && "wui-list-item--trailing-width",
    status !== undefined && `wui-list-item--status-${status}`,
    variants.variant[variant],
    variants.color[color],
    className,
  ]}
  style:--wui-list-item-meta-width={cssLength(metaWidth)}
  style:--wui-list-item-trailing-width={cssLength(trailingWidth)}
  style:padding={spacingInset(padding)}
>
  {#if binding.controller.getAction("start") !== undefined}
    <div
      {...partProps(binding.controller.getActionProps("start"))}
      class="wui-list-item__action"
    >
      <span class="wui-list-item__action-label">
        {#if binding.controller.getAction("start")?.icon !== undefined}
          {binding.controller.getAction("start")?.icon}
        {/if}{binding.controller.getAction("start")?.label}
      </span>
    </div>
  {/if}{#if binding.controller.getAction("end") !== undefined}
    <div {...partProps(binding.controller.getActionProps("end"))} class="wui-list-item__action">
      <span class="wui-list-item__action-label">
        {#if binding.controller.getAction("end")?.icon !== undefined}
          {binding.controller.getAction("end")?.icon}
        {/if}{binding.controller.getAction("end")?.label}
      </span>
    </div>
  {/if}{#if binding.controller.getElement() === "a"}
    <a {...partProps(binding.controller.getLinkProps())} class="wui-list-item__link">
      <span
        class={["wui-list-item__title", (titleLines !== undefined) && "wui-lines"]}
        style:--wui-lines={titleLines}
      >
        {#if typeof title === "function"}
          {@render title()}
        {:else}
          {(typeof title === "function" ? undefined : title)}
        {/if}
      </span>{#if selected}
        {" "}<span class="wui-sr-only">
          {stringsOf(env, "listItem", listItemDefaults).selected}
        </span>
      {/if}
    </a>
  {:else}
    {#if binding.controller.getElement() === "button"}
      <button {...partProps(binding.controller.getLinkProps())} class="wui-list-item__link">
        <span
          class={["wui-list-item__title", (titleLines !== undefined) && "wui-lines"]}
          style:--wui-lines={titleLines}
        >
          {#if typeof title === "function"}
            {@render title()}
          {:else}
            {(typeof title === "function" ? undefined : title)}
          {/if}
        </span>{#if selected}
          {" "}<span class="wui-sr-only">
            {stringsOf(env, "listItem", listItemDefaults).selected}
          </span>
        {/if}
      </button>
    {:else}
      <div class="wui-list-item__name">
        <span
          class={["wui-list-item__title", (titleLines !== undefined) && "wui-lines"]}
          style:--wui-lines={titleLines}
        >
          {#if typeof title === "function"}
            {@render title()}
          {:else}
            {(typeof title === "function" ? undefined : title)}
          {/if}
        </span>{#if selected}
          {" "}<span class="wui-sr-only">
            {stringsOf(env, "listItem", listItemDefaults).selected}
          </span>
        {/if}
      </div>
    {/if}
  {/if}{#if typeof description === "function" || ((typeof description === "function" ? undefined : description) !== undefined)}
    <div
      class={[
        "wui-list-item__description",
        (descriptionLines !== undefined) && "wui-lines",
      ]}
      style:--wui-lines={descriptionLines}
    >
      {#if typeof description === "function"}
        {@render description()}
      {:else}
        {(typeof description === "function" ? undefined : description)}
      {/if}
    </div>
  {/if}{#if leading !== undefined}
    <div class="wui-list-item__leading">
      {@render leading?.()}
    </div>
  {/if}{#if meta !== undefined || (metaWidth !== undefined)}
    <div class="wui-list-item__meta">
      {@render meta?.()}
    </div>
  {/if}{#if trailing !== undefined || (trailingWidth !== undefined)}
    <div class="wui-list-item__trailing">
      {@render trailing?.()}
    </div>
  {/if}{#if (!trailing !== undefined) && ((value !== undefined) || chevron || (checked !== undefined))}
    <div class={["wui-list-item__trailing", "wui-list-item__setting"]}>
      {#if value !== undefined}
        <span class="wui-list-item__value">
          {value}
        </span>
      {/if}{#if checked !== undefined}
        <span
          aria-hidden="true"
          class={["wui-list-item__switch", checked && "wui-list-item__switch--on"]}
        ></span>
      {/if}{#if chevron}
        <span aria-hidden="true" class="wui-list-item__chevron">
          <Glyph name="chevron-left" />
        </span>
      {/if}
    </div>
  {/if}{#if (options !== undefined) && (!trailing !== undefined)}
    <div
      class={[
        "wui-list-item__trailing",
        "wui-list-item__choice",
        (binding.controller.isChoiceShort() && (!binding.controller.isChoiceTiny())) && "wui-list-item__choice--short",
        binding.controller.isChoiceTiny() && "wui-list-item__choice--tiny",
      ]}
    >
      {#if binding.controller.isChoiceShort()}
        <fieldset
          {...partProps(binding.controller.getChoicesProps())}
          class="wui-list-item__choices"
        >
          <legend class="wui-sr-only">
            {(typeof title === "function" ? undefined : title)}
          </legend>{#each options as option (option?.value)}
            <button {...partProps(binding.controller.getChoiceProps(option))}>
              {option?.label}
            </button>
          {/each}
        </fieldset>
      {/if}<label class="wui-list-item__select">
        <span class="wui-sr-only">
          {(typeof title === "function" ? undefined : title)}
        </span><span aria-hidden="true" class="wui-list-item__value">
          {binding.controller.getChoiceLabel()}
        </span><span aria-hidden="true" class="wui-list-item__chevron">
          <Glyph name="chevron-down" />
        </span><select {...partProps(binding.controller.getSelectProps())}>
          {#each options as option (option?.value)}
            <option value={option?.value} disabled={option?.disabled}>
              {option?.label}
            </option>
          {/each}
        </select>
      </label>
    </div>
  {/if}{#if handle}
    <button
      {...partProps(binding.controller.getHandleProps(), { "aria-label": stringsOf(env, "listItem", listItemDefaults).move })}
      class="wui-list-item__handle"
    ></button>
  {/if}{#if children !== undefined}
    <div {...partProps(binding.controller.getContentProps())} class="wui-list-item__content">
      {@render children?.()}
    </div>
  {/if}
</div>
