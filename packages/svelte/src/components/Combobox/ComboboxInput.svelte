<!-- Generated from packages/core/src/blueprint/components/combobox.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated f3bfe310fffcba03 -->
<script lang="ts">
import { fieldValidityProps, formFieldInvalid } from "@weiui/core";
import { partProps, withListener } from "../../binding/core.svelte.ts";
import { diagnosed } from "../../binding/diagnostics.svelte.ts";
import { FieldContext } from "../Field/context.ts";
import { FormContext } from "../Form/context.ts";
import { ComboboxContext } from "./context.ts";
import { type ComboboxInputProps } from "./types.ts";

let {
  "aria-label": ariaLabelAttribute,
  "aria-labelledby": ariaLabelledbyAttribute,
  "aria-describedby": ariaDescribedbyAttribute,
  class: className,
  ...rest
}: ComboboxInputProps = $props();
const root = ComboboxContext.get("ComboboxInput");
const fieldContext = FieldContext.optional();
const formContext = FormContext.optional();
</script>

<input
  {...partProps(fieldValidityProps(root.controller.getInputProps(), fieldContext?.controller, formFieldInvalid(formContext?.controller, root.name), { "aria-label": ariaLabelAttribute ?? (root.ariaLabelAttribute ?? undefined), "aria-labelledby": ariaLabelledbyAttribute ?? (((ariaLabelAttribute ?? undefined) !== undefined) ? undefined : (root.ariaLabelledbyAttribute ?? undefined)), "aria-describedby": ariaDescribedbyAttribute ?? (root.ariaDescribedbyAttribute ?? undefined) }), withListener({ type: "text", ...rest }, "oninput", (event: Event) => {
  if (event.defaultPrevented) return;
  root.controller.setInputValue((event.currentTarget as HTMLInputElement).value);
  }))}
  bind:this={root.inputElement}
  class={["wui-combobox__input", className]}
  {@attach diagnosed({"label":"ComboboxInput","visible":"ComboboxInput"})}
/>
