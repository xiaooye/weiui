<script lang="ts">
import { createAttachmentKey } from "svelte/attachments";
import { comboboxContext } from "./context.ts";
import type { ComboboxInputProps } from "./types.ts";

let { oninput, class: className, ...rest }: ComboboxInputProps = $props();

const combobox = comboboxContext.get("ComboboxInput");
const attach = createAttachmentKey();
// One function for the life of the part: a new one would detach and attach again on every change.
const register = (element: HTMLElement) => {
  combobox.input = element;
  return () => {
    combobox.input = undefined;
  };
};

const props = $derived({
  ...combobox.part((c) => c.getInputProps(), {
    type: "text",
    ...rest,
    // Core keeps what was typed, unless the consumer's own handler prevented it.
    oninput: (event: Event & { currentTarget: HTMLInputElement }) => {
      oninput?.(event);
      if (!event.defaultPrevented) combobox.controller.setInputValue(event.currentTarget.value);
    },
  }),
  [attach]: register,
});
</script>

<input {...props} class={["wui-combobox__input", className]} />
