<!-- Generated from packages/core/src/blueprint/components/shelf.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 72f2cfe02a1d57ba -->
<!--
@component
Covers in as many columns as fit, in sections that fold: hundreds or thousands of them, of which only those near the view are on the page. It stands in a ScrollArea.
-->
<script lang="ts">
import { createShelfController, readDirection } from "@weiui/core";
import { bindController, ownerModel, partProps } from "../../binding/core.svelte.ts";
import Glyph from "../../binding/Glyph.svelte";
import { useSync, whileOn } from "../../binding/page.svelte.ts";
import { ScrollAreaContext } from "../ScrollArea/context.ts";
import { ShelfContext } from "./context.ts";
import { type ShelfProps } from "./types.ts";

let {
  sections,
  folds = $bindable(),
  defaultFolds,
  minItemWidth = 150,
  maxLanes,
  lanes,
  gap = 16,
  estimateSize,
  overscan,
  current,
  label,
  headingLevel = 2,
  onFoldsChange,
  onReachEnd,
  children,
  class: className,
  ...rest
}: ShelfProps = $props();
const scrollAreaContext = ScrollAreaContext.optional();
let elementElement: HTMLElement | null = $state(null);
const foldsModel = ownerModel(
  () => folds,
  (next) => (folds = next),
);
const binding = bindController(() =>
  createShelfController({
    sections: () => sections,
    folds: () => foldsModel.current,
    defaultFolds: defaultFolds,
    onFoldsChange: (next) => {
      const value = next;
      foldsModel.set(value);
      onFoldsChange?.(value);
    },
    minItemWidth: () => minItemWidth,
    maxLanes: () => maxLanes,
    lanes: () => lanes,
    gap: () => gap,
    get estimateSize() {
      return estimateSize;
    },
    overscan: () => overscan,
    current: () => current,
    label: () => label,
    onReachEnd: () => onReachEnd?.(),
    area: () => scrollAreaContext?.controller,
    direction: readDirection,
  }),
);
ShelfContext.set(binding);
whileOn(
  () => true,
  () => binding.controller.observe(elementElement),
);
useSync(
  () => binding.controller.getRevision(),
  () => binding.controller.rendered(),
);
export const scrollToKey = binding.controller.scrollToKey;
</script>

<div
  {...partProps(binding.controller.getRootProps(), rest)}
  bind:this={elementElement}
  class={["wui-virtual-list", className]}
>
  {#each binding.controller.getRows() as row (row?.key)}
    <div {...partProps(binding.controller.getItemProps(row))} class="wui-virtual-list__item">
      <div {...partProps(binding.controller.getRowProps())} class="wui-virtual-list__row">
        {#if row?.id !== undefined}
          {@render children?.({ id: binding.controller.getId(row) })}
        {:else}
          <svelte:element this={`h${headingLevel}`} class="wui-shelf__heading">
            {#if row?.section?.collapsible}
              <button
                {...partProps(binding.controller.getTriggerProps(row?.section))}
                class="wui-shelf__trigger"
              >
                {row?.section?.title}{" "}<span class="wui-shelf__count">
                  {binding.controller.getCount(row?.section)}
                </span><span aria-hidden="true" class="wui-shelf__icon">
                  <Glyph name="chevron-down" />
                </span>
              </button>
            {:else}
              {row?.section?.title}{" "}<span class="wui-shelf__count">
                {binding.controller.getCount(row?.section)}
              </span>
            {/if}
          </svelte:element>
        {/if}
      </div>
    </div>
  {/each}
</div>
