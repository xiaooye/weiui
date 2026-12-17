<script lang="ts">
import { createAccordionController } from "@weiui/core";
import { bindController } from "../../binding.svelte.ts";
import { accordionContext } from "./context.ts";
import type { AccordionProps } from "./types.ts";

let {
  type = "single",
  defaultValue,
  value = $bindable(),
  onValueChange,
  id,
  class: className,
  children,
  ...rest
}: AccordionProps = $props();

const uid = $props.id();
const accordion = bindController(() =>
  createAccordionController({
    id: id ?? `accordion-${uid}`,
    type: () => type,
    defaultValue,
    value: () => value,
    onValueChange: (next) => {
      value = [...next];
      onValueChange?.([...next]);
    },
  }),
);
accordionContext.set(accordion);

const root = $derived(accordion.part((c) => c.getRootProps(), rest));
</script>

<div {...root} class={["wui-accordion", className]}>
  {@render children?.()}
</div>
