<!-- Generated from packages/core/src/blueprint/components/accordion.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated bfe36f978c1f9aa4 -->
<script lang="ts">
import { partProps } from "../../binding/core.svelte.ts";
import { uniqueValue } from "../../binding/diagnostics.svelte.ts";
import { useSync } from "../../binding/page.svelte.ts";
import { AccordionContext, AccordionItemContext } from "./context.ts";
import { type AccordionItemProps } from "./types.ts";

let {
  value,
  disabled = false,
  open,
  children,
  child,
  class: className,
  ...rest
}: AccordionItemProps = $props();
const root = AccordionContext.get("AccordionItem");
uniqueValue(root, "Accordion", "AccordionItem", () => value);
AccordionItemContext.set({
  get value() {
    return value;
  },
  get disabled() {
    return disabled;
  },
});
useSync(
  () => [value, open] as const,
  (value) => root.controller.setItemOpen(...value),
);
</script>

{#if child}
  {@render child({ props: { ...partProps(root.controller.getItemProps(value, disabled), rest), class: ["wui-accordion__item", className] } })}
{:else}
  <div
    {...partProps(root.controller.getItemProps(value, disabled), rest)}
    class={["wui-accordion__item", className]}
  >
    {@render children?.({ open: root.controller.isExpanded(value) })}
  </div>
{/if}
