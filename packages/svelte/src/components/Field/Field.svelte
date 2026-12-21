<!-- Generated from packages/core/src/blueprint/components/field.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 1772633bf9cabc80 -->
<script lang="ts">
import {
  createFieldController,
  fieldStrings as fieldDefaults,
  formStrings as formDefaults,
  messageOf,
} from "@weiui/core";
import { Presence } from "../../binding/collection.svelte.ts";
import { stringsOf, useConfig } from "../../binding/config.svelte.ts";
import { bindController, partProps, share } from "../../binding/core.svelte.ts";
import { useSync } from "../../binding/page.svelte.ts";
import { FormContext } from "../Form/context.ts";
import { FieldContext } from "./context.ts";
import { type FieldProps } from "./types.ts";

let {
  id,
  error,
  success,
  validating = false,
  required = false,
  disabled = false,
  name,
  validate,
  children,
  class: className,
  ...rest
}: FieldProps = $props();
const env = useConfig();
const generatedId = $props.id();
const formContext = FormContext.optional();
const hasFieldDescription = new Presence();
const hasFieldLabel = new Presence();
const binding = bindController(() =>
  createFieldController({
    id: () => id ?? generatedId,
    error: () => error,
    success: () => success,
    validating: () => validating,
    required: () => required,
    disabled: () => disabled,
    hasDescription: () => hasFieldDescription.current,
    labelled: () => hasFieldLabel.current,
    form: () => formContext?.controller,
    name: () => name,
    validate: () => validate,
    strings: () => stringsOf(env, "form", formDefaults),
    locale: () => env().locale,
  }),
);
FieldContext.set(share(binding, { hasFieldDescription, hasFieldLabel }));
useSync(
  () => name,
  () => binding.controller.connect(),
);
</script>

<div {...partProps(binding.controller.getRootProps(), rest)} class={["wui-field", className]}>
  {@render children?.()}{#if binding.controller.getStatus()?.hasError}
    <p {...partProps(binding.controller.getErrorProps())} class="wui-field__error">
      {binding.controller.getStatus()?.error}
    </p>
  {/if}{#if (!binding.controller.getStatus()?.hasError) && binding.controller.getStatus()?.hasSuccessMessage}
    <p {...partProps(binding.controller.getSuccessProps())} class="wui-field__success">
      {messageOf(success)}
    </p>
  {/if}{#if binding.controller.getStatus()?.validating}
    <p {...partProps(binding.controller.getValidatingProps())} class="wui-field__validating">
      {stringsOf(env, "field", fieldDefaults).validating}
    </p>
  {/if}
</div>
