<!-- Generated from packages/core/src/blueprint/components/combobox.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated f140357a136fb054 -->
<script lang="ts">
import { partProps, withListener } from "../../binding/core.svelte.ts";
import { ComboboxContext } from "./context.ts";
import { type ComboboxInputProps } from "./types.ts";

let { class: className, ...rest }: ComboboxInputProps = $props();
const root = ComboboxContext.get("ComboboxInput");
</script>

<input
  {...partProps(root.controller.getInputProps(), withListener({ type: "text", ...rest }, "oninput", (event: Event) => {
  if (event.defaultPrevented) return;
  root.controller.setInputValue((event.currentTarget as HTMLInputElement).value);
  }))}
  bind:this={root.inputElement}
  class={["wui-combobox__input", className]}
/>
