<!-- Generated from packages/core/src/blueprint/components/form.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 7f78fb5ac4c785af -->
<script lang="ts">
import {
  createFormValidationController,
  type FormOutput,
  type StandardSchemaV1,
} from "@weiui/core";
import { bindController, partProps } from "../../binding/core.svelte.ts";
import { useWeiUI } from "../../binding/provider.svelte.ts";
import { FormContext } from "./context.ts";
import { type FormProps } from "./types.ts";

let {
  id,
  schema,
  nativeConstraints = true,
  firstCheck = "submit",
  values,
  onValidSubmit,
  onInvalidSubmit,
  children,
  class: className,
  ...rest
}: FormProps = $props();
const env = useWeiUI();
const generatedId = $props.id();
const binding = bindController(() =>
  createFormValidationController<FormOutput<StandardSchemaV1 | undefined>>({
    id: () => id ?? generatedId,
    schema: schema,
    nativeConstraints: () => nativeConstraints,
    firstCheck: () => firstCheck,
    values: () => values,
    onValidSubmit: onValidSubmit,
    onInvalidSubmit: onInvalidSubmit,
    strings: () => env.strings("form"),
    locale: () => env.locale(),
  }),
);
FormContext.set(binding);
</script>

<form {...partProps(binding.controller.getFormProps(), rest)} class={["wui-form", className]}>
  {@render children?.()}<div {...partProps(binding.controller.getStatusProps())} class="wui-sr-only">
    {binding.state.announcement}
  </div>
</form>
