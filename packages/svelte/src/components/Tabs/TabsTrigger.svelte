<script lang="ts">
import { tabsContext, tabsListContext } from "./context.ts";
import type { TabsTriggerProps } from "./types.ts";

let { value, disabled, class: className, children, ...rest }: TabsTriggerProps = $props();

const tabs = tabsContext.get("TabsTrigger");
const list = tabsListContext.get("TabsTrigger");

const trigger = $derived(
  tabs.part((c) => c.getTriggerProps(value, disabled ?? undefined, list), rest),
);
</script>

<button {...trigger} class={["wui-tabs__trigger", className]}>
  {@render children?.()}
</button>
