<script lang="ts">
import { tabsContext } from "./context.ts";
import type { TabsContentProps } from "./types.ts";

let { value, class: className, children, ...rest }: TabsContentProps = $props();

const tabs = tabsContext.get("TabsContent");

// Always rendered: Core keeps a panel that is not selected `hidden`.
const content = $derived(tabs.part((c) => c.getContentProps(value), rest));
</script>

<div {...content} class={["wui-tabs__content", className]}>
  {@render children?.()}
</div>
