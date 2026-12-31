<!-- Generated from packages/core/src/blueprint/components/radio-group.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 440229ac8fbed05a -->
<script lang="ts">
import { partProps } from "../../binding/core.svelte.ts";
import { diagnosed, uniqueValue } from "../../binding/diagnostics.svelte.ts";
import { useDomProperties } from "../../binding/page.svelte.ts";
import { RadioGroupContext } from "./context.ts";
import { type RadioGroupItemProps } from "./types.ts";

let {
  value,
  label,
  wrap,
  description,
  disabled,
  children,
  id: idAttribute,
  "aria-describedby": ariaDescribedbyAttribute,
  class: className,
  style,
  ...rest
}: RadioGroupItemProps = $props();
const root = RadioGroupContext.get("RadioGroupItem");
uniqueValue(root, "RadioGroup", "RadioGroupItem", () => value);
let radioElement: HTMLElement | null = $state(null);
useDomProperties(
  () => radioElement,
  () => ({ defaultChecked: root.defaultValue === value }),
);
</script>

<div {...{ style }} class={["wui-radio", className]}>
  <div class="wui-radio__row">
    <input
      {...partProps(root.controller.getItemProps(value, { id: (idAttribute ?? undefined), disabled: disabled, description: typeof description === "function" || ((typeof description === "function" ? undefined : description) !== undefined), describedBy: (ariaDescribedbyAttribute ?? undefined) }), rest)}
      bind:this={radioElement}
      class="wui-radio__input"
      {@attach diagnosed({"label":"RadioGroupItem","visible":"RadioGroupItem"})}
    />{#if children !== undefined || (label !== undefined)}
      <label
        {...partProps(root.controller.getLabelProps(value, { id: (idAttribute ?? undefined), disabled: disabled, description: typeof description === "function" || ((typeof description === "function" ? undefined : description) !== undefined), describedBy: (ariaDescribedbyAttribute ?? undefined) }))}
        class={[
          "wui-radio__label",
          (wrap === "anywhere") && "wui-wrap-anywhere",
          (wrap === "pre-wrap") && "wui-wrap-pre",
        ]}
      >
        {#if children}
          {@render children()}
        {:else}
          {label}
        {/if}
      </label>
    {/if}
  </div>{#if typeof description === "function" || ((typeof description === "function" ? undefined : description) !== undefined)}
    <p
      {...partProps(root.controller.getDescriptionProps(value, { id: (idAttribute ?? undefined), disabled: disabled, description: typeof description === "function" || ((typeof description === "function" ? undefined : description) !== undefined), describedBy: (ariaDescribedbyAttribute ?? undefined) }))}
      class="wui-radio__description"
    >
      {#if typeof description === "function"}
        {@render description()}
      {:else}
        {(typeof description === "function" ? undefined : description)}
      {/if}
    </p>
  {/if}
</div>
