<script lang="ts">
import { createSwitchController } from "@weiui/core";
import { bindController } from "../../binding.svelte.ts";
import type { SwitchProps } from "./types.ts";

let {
  checked = $bindable(),
  defaultChecked,
  onCheckedChange,
  label,
  invalid,
  disabled,
  size = "md",
  id,
  class: className,
  children,
  ...rest
}: SwitchProps = $props();

const uid = $props.id();
const choice = bindController(() =>
  createSwitchController({
    id: () => id ?? `switch-${uid}`,
    control: "input",
    defaultChecked,
    checked: () => checked,
    disabled: () => disabled ?? false,
    invalid: () => invalid ?? false,
    onCheckedChange: (next) => {
      checked = next;
      onCheckedChange?.(next);
    },
  }),
);

const root = $derived(choice.part((c) => c.getRootProps()));
const control = $derived(choice.part((c) => c.getInputProps(), rest));
const labelProps = $derived(choice.part((c) => c.getLabelProps()));
</script>

<div {...root} class={["wui-switch", size !== "md" && `wui-switch--${size}`, className]}>
  <span class="wui-switch__control">
    <input {...control} class="wui-switch__input" />
  </span>
  {#if children || label}
    <label {...labelProps} class="wui-switch__label">
      {#if children}{@render children()}{:else}{label}{/if}
    </label>
  {/if}
</div>
