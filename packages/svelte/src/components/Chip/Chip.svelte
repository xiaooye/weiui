<!-- Generated from packages/core/src/blueprint/components/chip.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 425e133a81ee666f -->
<script lang="ts">
import {
  chipStrings as chipDefaults,
  removeKeepingFocus,
  semanticPart,
  textContentOf,
} from "@weiui/core";
import { stringsOf, useConfig } from "../../binding/config.svelte.ts";
import { withListener } from "../../binding/core.svelte.ts";
import { afterRender } from "../../binding/page.svelte.ts";
import { type ChipProps } from "./types.ts";

let {
  disabled = false,
  color: explicitColor,
  size: explicitSize,
  variant: explicitVariant,
  onRemove,
  icon,
  children,
  class: className,
  style,
  ...rest
}: ChipProps = $props();
const env = useConfig();
const color = $derived(
  explicitColor === undefined ? (env().defaults?.Chip?.color ?? "default") : explicitColor,
);
const size = $derived(
  explicitSize === undefined ? (env().defaults?.Chip?.size ?? "md") : explicitSize,
);
const variant = $derived(
  explicitVariant === undefined ? (env().defaults?.Chip?.variant ?? "filled") : explicitVariant,
);
let chipElement: HTMLElement | null = $state(null);
let rootElement: HTMLElement | null = $state(null);
let labelElement: HTMLElement | null = $state(null);
let localLabel = $state("");
afterRender(
  () => undefined,
  () => {
    localLabel = textContentOf(labelElement);
  },
);
/** The classes of its variants, by prop and value. */
const variants = {
  color: {
    default: "",
    primary: "wui-chip--primary",
    success: "wui-chip--success",
    warning: "wui-chip--warning",
    destructive: "wui-chip--destructive",
  },
  size: { sm: "wui-chip--sm", md: "", lg: "wui-chip--lg" },
  variant: { filled: "", outlined: "wui-chip--outlined" },
} as const;
</script>

{#if rest.onclick !== undefined}
  <span
    {...semanticPart("chip", "root")}
    {...{ style }}
    aria-disabled={disabled ? "true" : undefined}
    data-disabled={disabled ? "" : undefined}
    bind:this={chipElement}
    class={[
      "wui-chip",
      disabled && "wui-chip--disabled",
      "wui-chip--clickable",
      variants.color[color],
      variants.size[size],
      variants.variant[variant],
      className,
    ]}
  >
    <button
      {...rest}
      type="button"
      disabled={disabled}
      bind:this={rootElement}
      class="wui-chip__action"
    >
      {#if icon !== undefined}
        <span aria-hidden="true" class="wui-chip__icon">
          {@render icon?.()}
        </span>
      {/if}<span bind:this={labelElement} class="wui-chip__label">
        {@render children?.()}
      </span>
    </button>{#if onRemove !== undefined && (!disabled)}
      <button
        {...withListener({}, "onclick", (event: Event) => {
        if (event.defaultPrevented) return;
        removeKeepingFocus(chipElement ?? rootElement, () => onRemove?.());
        })}
        type="button"
        aria-label={stringsOf(env, "chip", chipDefaults)?.remove(localLabel)}
        class="wui-chip__remove"
      >
        ×
      </button>
    {/if}
  </span>
{:else}
  <span
    {...semanticPart("chip", "root")}
    {...{ ...rest, style }}
    aria-disabled={disabled ? "true" : undefined}
    data-disabled={disabled ? "" : undefined}
    bind:this={rootElement}
    class={[
      "wui-chip",
      disabled && "wui-chip--disabled",
      variants.color[color],
      variants.size[size],
      variants.variant[variant],
      className,
    ]}
  >
    {#if icon !== undefined}
      <span aria-hidden="true" class="wui-chip__icon">
        {@render icon?.()}
      </span>
    {/if}<span bind:this={labelElement} class="wui-chip__label">
      {@render children?.()}
    </span>{#if onRemove !== undefined && (!disabled)}
      <button
        {...withListener({}, "onclick", (event: Event) => {
        if (event.defaultPrevented) return;
        removeKeepingFocus(chipElement ?? rootElement, () => onRemove?.());
        })}
        type="button"
        aria-label={stringsOf(env, "chip", chipDefaults)?.remove(localLabel)}
        class="wui-chip__remove"
      >
        ×
      </button>
    {/if}
  </span>
{/if}
