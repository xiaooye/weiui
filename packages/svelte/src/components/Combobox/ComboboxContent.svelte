<script lang="ts">
import { labelOf } from "@weiui/core";
import { showLayer, watchOutsidePress } from "../../dom.ts";
import { comboboxContext } from "./context.ts";
import type { ComboboxContentProps } from "./types.ts";

let { class: className, children, ...rest }: ComboboxContentProps = $props();

const combobox = comboboxContext.get("ComboboxContent");
const isOpen = $derived(combobox.state && combobox.controller.isOpen());
// Rendered while closed too, `hidden`: the options are known before the list first opens.
// Named as the field is named, never by the text in it.
const content = $derived(combobox.part((c) => c.getContentProps(labelOf(combobox.input)), rest));

function listbox(element: HTMLElement) {
  combobox.options.content = element;
  return () => {
    combobox.options.content = undefined;
  };
}

// In the top layer, below the field and at least as wide, where the browser can; measured where
// it cannot.
$effect(() => {
  const content = combobox.options.content;
  if (!isOpen || !content) return;
  return showLayer(content, { anchor: combobox.input, offset: 4, matchWidth: true });
});

// The field's own events drive the list: a press on it is not one outside.
$effect(() => {
  const content = combobox.options.content;
  if (!isOpen || !content) return;
  return watchOutsidePress(() => [content, combobox.input], combobox.controller);
});
</script>

<div {...content} {@attach listbox} class={["wui-combobox__content", className]}>
  {@render children?.()}
</div>
