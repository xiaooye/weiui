<script lang="ts">
import { tabsContext, tabsListContext } from "./context.ts";
import type { TabsListProps } from "./types.ts";

let {
  orientation = "horizontal",
  loop = true,
  activationMode = "automatic",
  class: className,
  children,
  ...rest
}: TabsListProps = $props();

const tabs = tabsContext.get("TabsList");
const options = {
  get orientation() {
    return orientation;
  },
  get loop() {
    return loop;
  },
  get activationMode() {
    return activationMode;
  },
};
tabsListContext.set(options);

const list = $derived(tabs.part((c) => c.getListProps(options), rest));
</script>

<div {...list} class={["wui-tabs__list", className]}>
  {@render children?.()}
</div>
