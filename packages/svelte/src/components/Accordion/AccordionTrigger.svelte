<!-- Generated from packages/core/src/blueprint/components/accordion.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 72ca23b394aba0d7 -->
<script lang="ts">
import { partProps } from "../../binding/core.svelte.ts";
import { diagnosed } from "../../binding/diagnostics.svelte.ts";
import Glyph from "../../binding/Glyph.svelte";
import { AccordionContext, AccordionItemContext } from "./context.ts";
import { type AccordionTriggerProps } from "./types.ts";

let {
  disabled,
  headingLevel = 3,
  children,
  class: className,
  ...rest
}: AccordionTriggerProps = $props();
const root = AccordionContext.get("AccordionTrigger");
const accordionItem = AccordionItemContext.get("AccordionTrigger");
</script>

<svelte:element this={`h${headingLevel}`}>
  <button
    {...partProps(root.controller.getTriggerProps(accordionItem.value, disabled ?? accordionItem.disabled), rest)}
    class={["wui-accordion__trigger", className]}
    {@attach diagnosed({"name":"AccordionTrigger","visible":"AccordionTrigger"})}
  >
    {@render children?.()}<span aria-hidden="true" class="wui-accordion__icon">
      <Glyph name="chevron-down" />
    </span>
  </button>
</svelte:element>
