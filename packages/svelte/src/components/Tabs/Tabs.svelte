<script lang="ts">
import { createTabsController } from "@weiui/core";
import { bindController } from "../../binding.svelte.ts";
import { tabsContext } from "./context.ts";
import type { TabsProps } from "./types.ts";

let {
  defaultValue,
  value = $bindable(),
  onValueChange,
  id,
  class: className,
  children,
  ...rest
}: TabsProps = $props();

const uid = $props.id();
const tabs = bindController(() =>
  createTabsController({
    id: id ?? `tabs-${uid}`,
    defaultValue,
    value: () => value,
    onValueChange: (next) => {
      value = next;
      onValueChange?.(next);
    },
  }),
);
tabsContext.set(tabs);

const root = $derived(tabs.part((c) => c.getRootProps(), rest));
</script>

<div {...root} class={["wui-tabs", className]}>
  {@render children?.()}
</div>
