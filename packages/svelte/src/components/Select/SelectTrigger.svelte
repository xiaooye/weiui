<script lang="ts">
import { createAttachmentKey } from "svelte/attachments";
import { selectContext } from "./context.ts";
import type { SelectTriggerProps } from "./types.ts";

let { class: className, children, ...rest }: SelectTriggerProps = $props();

const select = selectContext.get("SelectTrigger");
const attach = createAttachmentKey();
// One function for the life of the part: a new one would detach and attach again on every change.
const register = (element: HTMLElement) => {
  select.trigger = element;
  return () => {
    select.trigger = undefined;
  };
};

// Focus stays here as the list opens (the APG combobox pattern): the trigger takes the keys and
// points at the highlighted option with `aria-activedescendant`.
const props = $derived({
  ...select.part((c) => c.getTriggerProps(), rest),
  [attach]: register,
});
</script>

<button {...props} class={["wui-select__trigger", className]}>{@render children?.()}</button>
