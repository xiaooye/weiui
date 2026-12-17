<script lang="ts">
import { returnFocus, watchOutsidePress } from "../../dom.ts";
import { selectContext } from "./context.ts";
import type { SelectContentProps } from "./types.ts";

let { class: className, children, ...rest }: SelectContentProps = $props();

const select = selectContext.get("SelectContent");
const isOpen = $derived(select.state && select.controller.isOpen());
// Rendered while closed too, `hidden`: the options are known, and name the chosen value.
const content = $derived(select.part((c) => c.getContentProps(), rest));

function listbox(element: HTMLElement) {
  select.options.content = element;
  return () => {
    select.options.content = undefined;
  };
}

// The trigger's own click toggles the list: a press on it is not one outside. As the list
// closes with focus in it, focus goes back to the trigger.
$effect(() => {
  const content = select.options.content;
  if (!isOpen || !content) return;
  const stop = watchOutsidePress(() => [content, select.trigger], select.controller);
  return () => {
    stop();
    returnFocus(content, select.trigger);
  };
});
</script>

<div {...content} tabindex="-1" {@attach listbox} class={["wui-select__content", className]}>
  {@render children?.()}
</div>
