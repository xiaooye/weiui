<!-- Generated from packages/core/src/blueprint/components/virtual-list.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 1371f4b40e533c7d -->
<!--
@component
A list of hundreds or thousands of rows, of which only those near the view are on the page. It stands in a ScrollArea. Listened to, `reorder` lets a row be dragged by the `handle` of its ListItem.
-->
<script lang="ts">
import {
  createVirtualListController,
  holdOrder,
  lastMove,
  listStrings as listDefaults,
  readDirection,
} from "@weiui/core";
import { stringsOf, useConfig } from "../../binding/config.svelte.ts";
import { bindController, partProps } from "../../binding/core.svelte.ts";
import { useSync, whileOn } from "../../binding/page.svelte.ts";
import { ScrollAreaContext } from "../ScrollArea/context.ts";
import { VirtualListContext } from "./context.ts";
import { type VirtualListProps } from "./types.ts";

let {
  count,
  getKey,
  estimateSize = 48,
  lanes,
  minLaneWidth,
  maxLanes,
  gap = 0,
  rowGap,
  isHeading,
  isWide,
  overscan = 1,
  label,
  onReachEnd,
  onReorder,
  children,
  "aria-label": ariaLabelAttribute,
  class: className,
  ...rest
}: VirtualListProps = $props();
const env = useConfig();
const scrollAreaContext = ScrollAreaContext.optional();
let elementElement: HTMLElement | null = $state(null);
const binding = bindController(() =>
  createVirtualListController({
    count: () => count,
    get getKey() {
      return getKey;
    },
    get estimateSize() {
      return estimateSize;
    },
    lanes: () => lanes,
    minLaneWidth: () => minLaneWidth,
    maxLanes: () => maxLanes,
    gap: () => gap,
    rowGap: () => rowGap,
    get isHeading() {
      return isHeading;
    },
    get isWide() {
      return isWide;
    },
    overscan: () => overscan,
    label: () => label ?? ariaLabelAttribute,
    area: () => scrollAreaContext?.controller,
    direction: readDirection,
    onReachEnd: () => onReachEnd?.(),
  }),
);
VirtualListContext.set(binding);
whileOn(
  () => true,
  () => binding.controller.observe(elementElement),
);
useSync(
  () => binding.controller.getRevision(),
  () => binding.controller.rendered(),
);
whileOn(
  () => onReorder !== undefined,
  () =>
    holdOrder(
      elementElement,
      () => onReorder?.(lastMove(elementElement)),
      stringsOf(env, "list", listDefaults).moved,
    ),
);
export const scrollToKey = binding.controller.scrollToKey;
</script>

<div
  {...partProps(binding.controller.getRootProps(), rest)}
  bind:this={elementElement}
  class={["wui-virtual-list", className]}
>
  {#each binding.controller.getItems() as row (row?.key)}
    <div {...partProps(binding.controller.getItemProps(row))} class="wui-virtual-list__item">
      <div {...partProps(binding.controller.getRowProps())} class="wui-virtual-list__row">
        {@render children?.({ index: row?.index })}
      </div>
    </div>
  {/each}
</div>
