<!-- Generated from packages/core/src/blueprint/components/select.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 3b7be6fd96efd747 -->
<script lang="ts">
import { fieldValidityProps, formFieldInvalid } from "@weiui/core";
import { attachment, partProps } from "../../binding/core.svelte.ts";
import { diagnosed } from "../../binding/diagnostics.svelte.ts";
import { FieldContext } from "../Field/context.ts";
import { FormContext } from "../Form/context.ts";
import { SelectContext } from "./context.ts";
import { type SelectTriggerProps } from "./types.ts";

let {
  children,
  child,
  "aria-label": ariaLabelAttribute,
  "aria-labelledby": ariaLabelledbyAttribute,
  "aria-describedby": ariaDescribedbyAttribute,
  class: className,
  ...rest
}: SelectTriggerProps = $props();
const root = SelectContext.get("SelectTrigger");
const fieldContext = FieldContext.optional();
const formContext = FormContext.optional();
</script>

{#if child}
  {@render child({ props: { ...partProps(fieldValidityProps(root.controller.getTriggerProps(), fieldContext?.controller, formFieldInvalid(formContext?.controller, root.name), { "aria-label": ariaLabelAttribute ?? (root.ariaLabelAttribute ?? undefined), "aria-labelledby": ariaLabelledbyAttribute ?? (((ariaLabelAttribute ?? undefined) !== undefined) ? undefined : (root.ariaLabelledbyAttribute ?? undefined)), "aria-describedby": ariaDescribedbyAttribute ?? (root.ariaDescribedbyAttribute ?? undefined) }), { disabled: root.disabled, ...rest }), ...attachment((element) => {
  root.triggerElement = element as HTMLElement;
  return () => {
  root.triggerElement = null;
  };
  }), class: ["wui-select__trigger", className] } })}
{:else}
  <button
    {...partProps(fieldValidityProps(root.controller.getTriggerProps(), fieldContext?.controller, formFieldInvalid(formContext?.controller, root.name), { "aria-label": ariaLabelAttribute ?? (root.ariaLabelAttribute ?? undefined), "aria-labelledby": ariaLabelledbyAttribute ?? (((ariaLabelAttribute ?? undefined) !== undefined) ? undefined : (root.ariaLabelledbyAttribute ?? undefined)), "aria-describedby": ariaDescribedbyAttribute ?? (root.ariaDescribedbyAttribute ?? undefined) }), { disabled: root.disabled, ...rest })}
    bind:this={root.triggerElement}
    class={["wui-select__trigger", className]}
    {@attach diagnosed({"label":"SelectTrigger","visible":"SelectTrigger"})}
  >
    {@render children?.()}
  </button>
{/if}
