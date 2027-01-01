<!-- Generated from packages/core/src/blueprint/components/list.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated f65ff20df636220f -->
<!--
@component
Items one above another, their ends lined up, a thin line between rows. Give it a name. With `onReorder` a reader moves an item by its `handle`, with a finger, a mouse or the arrow keys: it is told `from` and `to`, and you put your data in that order.
-->
<script lang="ts">
import { holdOrder, lastMove, listStrings as listDefaults, semanticPart } from "@weiui/core";
import { stringsOf, useConfig } from "../../binding/config.svelte.ts";
import { attachment } from "../../binding/core.svelte.ts";
import { whileOn } from "../../binding/page.svelte.ts";
import { ListContext } from "./context.ts";
import { type ListProps } from "./types.ts";

let {
  density = "comfortable",
  label,
  onReorder,
  children,
  child,
  class: className,
  ...rest
}: ListProps = $props();
const env = useConfig();
let elementElement: HTMLElement | null = $state(null);
ListContext.set({
  get density() {
    return density;
  },
});
whileOn(
  () => onReorder !== undefined,
  () =>
    holdOrder(
      elementElement,
      () => onReorder?.(lastMove(elementElement)),
      stringsOf(env, "list", listDefaults).moved,
    ),
);
</script>

{#if child}
  {@render child({ props: { role: "list", "aria-label": label, ...semanticPart("list", "root"), ...rest, ...attachment((element) => {
  elementElement = element as HTMLElement;
  return () => {
  elementElement = null;
  };
  }), class: ["wui-list", className] } })}
{:else}
  <div
    role="list"
    aria-label={label}
    {...semanticPart("list", "root")}
    {...rest}
    bind:this={elementElement}
    class={["wui-list", className]}
  >
    {@render children?.()}
  </div>
{/if}
