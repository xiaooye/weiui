<script lang="ts">
import { accordionContext, accordionItemContext } from "./context.ts";
import type { AccordionTriggerProps } from "./types.ts";

let {
  headingLevel = 3,
  disabled,
  class: className,
  children,
  ...rest
}: AccordionTriggerProps = $props();

const accordion = accordionContext.get("AccordionTrigger");
const item = accordionItemContext.get("AccordionTrigger");

const trigger = $derived(
  accordion.part((c) => c.getTriggerProps(item.value, disabled ?? item.disabled), rest),
);
</script>

<svelte:element this={`h${headingLevel}`}>
  <button {...trigger} class={["wui-accordion__trigger", className]}>
    {@render children?.()}
    <span class="wui-accordion__icon" aria-hidden="true">▾</span>
  </button>
</svelte:element>
