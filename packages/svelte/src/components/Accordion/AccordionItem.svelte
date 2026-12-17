<script lang="ts">
import { accordionContext, accordionItemContext } from "./context.ts";
import type { AccordionItemProps } from "./types.ts";

let { value, disabled = false, class: className, children, ...rest }: AccordionItemProps = $props();

const accordion = accordionContext.get("AccordionItem");
accordionItemContext.set({
  get value() {
    return value;
  },
  get disabled() {
    return disabled;
  },
});

const item = $derived(accordion.part((c) => c.getItemProps(value, disabled), rest));
</script>

<div {...item} class={["wui-accordion__item", className]}>
  {@render children?.()}
</div>
