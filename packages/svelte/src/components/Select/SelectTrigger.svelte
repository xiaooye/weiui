<!-- Generated from packages/core/src/blueprint/components/select.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 09d3475fb3c14c0c -->
<script lang="ts">
import { fieldValidityProps, formFieldInvalid } from "@weiui/core";
import { attachment, partProps } from "../../binding/core.svelte.ts";
import { diagnosed } from "../../binding/diagnostics.svelte.ts";
import { FieldContext } from "../Field/context.ts";
import { FormContext } from "../Form/context.ts";
import { SelectContext } from "./context.ts";
import { type SelectTriggerProps } from "./types.ts";

let { children, child, class: className, ...rest }: SelectTriggerProps = $props();
const root = SelectContext.get("SelectTrigger");
const fieldContext = FieldContext.optional();
const formContext = FormContext.optional();
</script>

{#if child}
  {@render child({ props: { ...partProps(fieldValidityProps(root.controller.getTriggerProps(), fieldContext?.controller, formFieldInvalid(formContext?.controller, root.name)), { disabled: root.disabled, ...rest }), ...attachment((element) => {
  root.triggerElement = element as HTMLElement;
  return () => {
  root.triggerElement = null;
  };
  }), class: ["wui-select__trigger", className] } })}
{:else}
  <button
    {...partProps(fieldValidityProps(root.controller.getTriggerProps(), fieldContext?.controller, formFieldInvalid(formContext?.controller, root.name)), { disabled: root.disabled, ...rest })}
    bind:this={root.triggerElement}
    class={["wui-select__trigger", className]}
    {@attach diagnosed({"name":"SelectTrigger"}, child !== undefined)}
  >
    {@render children?.()}
  </button>
{/if}
