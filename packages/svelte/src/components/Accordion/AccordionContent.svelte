<!-- Generated from packages/core/src/blueprint/components/accordion.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 3e50dd5cd0163f15 -->
<script lang="ts">
import { partProps } from "../../binding/core.svelte.ts";
import { AccordionContext, AccordionItemContext } from "./context.ts";
import { type AccordionContentProps } from "./types.ts";

let { children, class: className, ...rest }: AccordionContentProps = $props();
const root = AccordionContext.get("AccordionContent");
const accordionItem = AccordionItemContext.get("AccordionContent");
</script>

<div
  {...partProps(root.controller.getContentProps(accordionItem.value), rest)}
  class={["wui-accordion__content", className]}
>
  <div class="wui-accordion__content-inner">
    {@render children?.()}
  </div>
</div>
