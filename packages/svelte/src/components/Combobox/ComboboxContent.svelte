<script lang="ts">
import { watchOutsidePress } from "../../dom.ts";
import { comboboxContext } from "./context.ts";
import type { ComboboxContentProps } from "./types.ts";

let { class: className, children, ...rest }: ComboboxContentProps = $props();

const combobox = comboboxContext.get("ComboboxContent");
const isOpen = $derived(combobox.state && combobox.controller.isOpen());
// Rendered while closed too, `hidden`: the options are known before the list first opens.
const content = $derived(combobox.part((c) => c.getContentProps(), rest));

function listbox(element: HTMLElement) {
  combobox.options.content = element;
  return () => {
    combobox.options.content = undefined;
  };
}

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
