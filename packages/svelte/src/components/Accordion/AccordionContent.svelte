<script lang="ts">
import { accordionContext, accordionItemContext } from "./context.ts";
import type { AccordionContentProps } from "./types.ts";

let { class: className, children, ...rest }: AccordionContentProps = $props();

const accordion = accordionContext.get("AccordionContent");
const item = accordionItemContext.get("AccordionContent");

// Always rendered: Core keeps a closed panel `hidden`, so it needs no stylesheet to collapse.
const content = $derived(accordion.part((c) => c.getContentProps(item.value), rest));
</script>

<div {...content} class={["wui-accordion__content", className]}>
  <div class="wui-accordion__content-inner">{@render children?.()}</div>
</div>
