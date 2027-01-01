<!-- Generated from packages/core/src/blueprint/components/button.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated d216a56a6905047f -->
<script lang="ts">
import {
  announceOnPage,
  atSize,
  atSizes,
  preparePageAnnouncer,
  semanticPart,
  spinnerStrings as spinnerDefaults,
} from "@weiui/core";
import { stringsOf, useConfig } from "../../binding/config.svelte.ts";
import { addStyle, refuse } from "../../binding/core.svelte.ts";
import { diagnosed } from "../../binding/diagnostics.svelte.ts";
import { onRise, whileOn } from "../../binding/page.svelte.ts";
import { ButtonGroupContext } from "../ButtonGroup/context.ts";
import Spinner from "../Spinner/Spinner.svelte";
import { type ButtonProps } from "./types.ts";

let {
  lines,
  size,
  at,
  disabled = false,
  dim = false,
  loading,
  iconOnly = false,
  dot = false,
  variant: explicitVariant,
  color: explicitColor,
  shape: explicitShape,
  fullWidth: explicitFullWidth,
  startIcon,
  children,
  endIcon,
  child,
  class: className,
  ...rest
}: ButtonProps = $props();
const env = useConfig();
const variant = $derived(
  explicitVariant === undefined ? (env().defaults?.Button?.variant ?? "solid") : explicitVariant,
);
const color = $derived(
  explicitColor === undefined ? (env().defaults?.Button?.color ?? "primary") : explicitColor,
);
const shape = $derived(
  explicitShape === undefined ? (env().defaults?.Button?.shape ?? "box") : explicitShape,
);
const fullWidth = $derived(
  explicitFullWidth === undefined
    ? (env().defaults?.Button?.fullWidth ?? false)
    : explicitFullWidth,
);
const buttonGroupContext = ButtonGroupContext.optional();
whileOn(
  () => loading !== undefined,
  () => preparePageAnnouncer(document),
);
onRise(
  () => loading,
  () => {
    announceOnPage(document, stringsOf(env, "spinner", spinnerDefaults)?.label);
  },
);
/** The classes of its variants, by prop and value. */
const variants = {
  variant: {
    solid: "wui-button--solid",
    outline: "wui-button--outline",
    ghost: "wui-button--ghost",
    soft: "wui-button--soft",
    link: "wui-button--link",
    overlay: "wui-button--overlay",
  },
  color: {
    primary: "",
    neutral: "wui-button--neutral",
    destructive: "wui-button--destructive",
    success: "wui-button--success",
    warning: "wui-button--warning",
  },
  shape: { box: "", round: "wui-button--round" },
} as const;
</script>

{#if child}
  {@render child({ props: addStyle({ ...semanticPart("button", "root", { variant, size: size ?? buttonGroupContext?.size ?? "md", disabled: disabled || loading }), ...refuse(rest, "onclick", () => loading), "data-at": atSizes(at), disabled: disabled, "aria-busy": loading ? "true" : undefined, "aria-disabled": (disabled || loading || dim) ? "true" : undefined, "data-dim": dim ? "" : undefined, "data-loading": loading ? "" : undefined, class: [
    "wui-button",
    ((size ?? buttonGroupContext?.size ?? "md") === "xs") && "wui-button--xs",
    ((size ?? buttonGroupContext?.size ?? "md") === "sm") && "wui-button--sm",
    ((size ?? buttonGroupContext?.size ?? "md") === "lg") && "wui-button--lg",
    ((size ?? buttonGroupContext?.size ?? "md") === "xl") && "wui-button--xl",
    ((size ?? buttonGroupContext?.size ?? "md") === "2xl") && "wui-button--2xl",
    ((size ?? buttonGroupContext?.size ?? "md") === "icon") && "wui-button--icon",
    iconOnly && "wui-button--icon-only",
    dot && "wui-button--dotted",
    (lines !== undefined) && "wui-truncate",
    variants.variant[variant],
    variants.color[color],
    variants.shape[shape],
    fullWidth && "wui-button--full-width",
    className,
  ] }, { "--wui-button-at-block": atSize(at, size ?? buttonGroupContext?.size ?? "md", "--wui-button-block"), "--wui-button-at-inline": atSize(at, size ?? buttonGroupContext?.size ?? "md", "--wui-button-inline"), "--wui-button-at-edge": atSize(at, size ?? buttonGroupContext?.size ?? "md", "--wui-button-edge"), "--wui-button-at-font": atSize(at, size ?? buttonGroupContext?.size ?? "md", "--wui-button-font"), "--wui-button-at-corner": atSize(at, size ?? buttonGroupContext?.size ?? "md", "--wui-button-corner"), "--wui-button-at-square": atSize(at, size ?? buttonGroupContext?.size ?? "md", "--wui-button-square") }) })}
{:else}
  <button
    type="button"
    {...semanticPart("button", "root", { variant, size: size ?? buttonGroupContext?.size ?? "md", disabled: disabled || loading })}
    {...refuse(rest, "onclick", () => loading)}
    data-at={atSizes(at)}
    disabled={disabled}
    aria-busy={loading ? "true" : undefined}
    aria-disabled={(disabled || loading || dim) ? "true" : undefined}
    data-dim={dim ? "" : undefined}
    data-loading={loading ? "" : undefined}
    class={[
      "wui-button",
      ((size ?? buttonGroupContext?.size ?? "md") === "xs") && "wui-button--xs",
      ((size ?? buttonGroupContext?.size ?? "md") === "sm") && "wui-button--sm",
      ((size ?? buttonGroupContext?.size ?? "md") === "lg") && "wui-button--lg",
      ((size ?? buttonGroupContext?.size ?? "md") === "xl") && "wui-button--xl",
      ((size ?? buttonGroupContext?.size ?? "md") === "2xl") && "wui-button--2xl",
      ((size ?? buttonGroupContext?.size ?? "md") === "icon") && "wui-button--icon",
      iconOnly && "wui-button--icon-only",
      dot && "wui-button--dotted",
      (lines !== undefined) && "wui-truncate",
      variants.variant[variant],
      variants.color[color],
      variants.shape[shape],
      fullWidth && "wui-button--full-width",
      className,
    ]}
    style:--wui-button-at-block={atSize(at, size ?? buttonGroupContext?.size ?? "md", "--wui-button-block")}
    style:--wui-button-at-inline={atSize(at, size ?? buttonGroupContext?.size ?? "md", "--wui-button-inline")}
    style:--wui-button-at-edge={atSize(at, size ?? buttonGroupContext?.size ?? "md", "--wui-button-edge")}
    style:--wui-button-at-font={atSize(at, size ?? buttonGroupContext?.size ?? "md", "--wui-button-font")}
    style:--wui-button-at-corner={atSize(at, size ?? buttonGroupContext?.size ?? "md", "--wui-button-corner")}
    style:--wui-button-at-square={atSize(at, size ?? buttonGroupContext?.size ?? "md", "--wui-button-square")}
    {@attach diagnosed({"name":"Button","visible":"Button"}, child !== undefined)}
  >
    {#if loading}
      <span aria-hidden="true" class="wui-button-icon">
        <Spinner size={(((size ?? buttonGroupContext?.size ?? "md") === "lg") || ((size ?? buttonGroupContext?.size ?? "md") === "2xl")) ? "md" : "sm"} label="" />
      </span>
    {/if}{#if (!loading) && startIcon !== undefined}
      <span aria-hidden="true" class="wui-button-icon">
        {@render startIcon?.()}
      </span>
    {/if}<span class="wui-button-label">
      {@render children?.()}
    </span>{#if endIcon !== undefined}
      <span aria-hidden="true" class="wui-button-icon">
        {@render endIcon?.()}
      </span>
    {/if}
  </button>
{/if}
