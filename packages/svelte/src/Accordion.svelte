<script lang="ts">
import { createAccordionController } from "@weiui/core";
import { normalizeSvelteProps } from "./internal.js";

type Item = { value: string; label?: string; content?: string; disabled?: boolean };
let {
  items = [],
  value = $bindable<string[]>([]),
  type = "single",
  id = "wui-accordion",
} = $props<{ items?: Item[]; value?: string[]; type?: "single" | "multiple"; id?: string }>();
const controller = createAccordionController({
  id,
  type,
  defaultValue: value,
  onValueChange: (next) => (value = [...next]),
});
let state = $state(controller.getState());
$effect(() => {
  const off = controller.subscribe((next) => (state = next));
  return off;
});
$effect(() => {
  if (value.length !== state.expanded.size || value.some((v) => !state.expanded.has(v)))
    controller.syncValue(value);
});
function p(kind: "root" | "item" | "trigger" | "content", item?: Item) {
  state;
  if (kind === "root") return normalizeSvelteProps(controller.getRootProps());
  if (kind === "item")
    // biome-ignore lint/style/noNonNullAssertion: baseline 2026-12-16: was here before the linter; settle it when this code is next reworked
    return normalizeSvelteProps(controller.getItemProps(item!.value, item!.disabled));
  if (kind === "trigger")
    // biome-ignore lint/style/noNonNullAssertion: baseline 2026-12-16: was here before the linter; settle it when this code is next reworked
    return normalizeSvelteProps(controller.getTriggerProps(item!.value, item!.disabled));
  // biome-ignore lint/style/noNonNullAssertion: baseline 2026-12-16: was here before the linter; settle it when this code is next reworked
  return normalizeSvelteProps(controller.getContentProps(item!.value));
}
</script>
<div {...p("root")} class="wui-accordion">{#each items as item (item.value)}<div {...p("item",item)} class="wui-accordion__item"><button {...p("trigger",item)} class="wui-accordion__trigger">{item.label??item.value}</button><div {...p("content",item)} class="wui-accordion__content">{item.content??""}</div></div>{/each}</div>
