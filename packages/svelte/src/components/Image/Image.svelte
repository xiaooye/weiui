<!-- Generated from packages/core/src/blueprint/components/image.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 6d7307e38f7fc379 -->
<!--
@component
A picture in a frame that keeps its size before the picture comes, once it has, and if it never does.
-->
<script lang="ts">
import {
  createImageController,
  cssLength,
  imageStrings as imageDefaults,
  imageNameOf,
  imageToneOf,
} from "@weiui/core";
import { stringsOf, useConfig } from "../../binding/config.svelte.ts";
import { bindController, partProps } from "../../binding/core.svelte.ts";
import Glyph from "../../binding/Glyph.svelte";
import { useSync, whileOn } from "../../binding/page.svelte.ts";
import { ImageContext } from "./context.ts";
import { type ImageProps } from "./types.ts";

let {
  src,
  srcSet,
  placeholder,
  sizes,
  alt,
  ratio,
  fit = "auto",
  position,
  loading = "lazy",
  priority = false,
  width,
  fallbackText,
  fallbackDirection = "horizontal",
  fallbackTone = "default",
  badge,
  badgeTone = "default",
  progress,
  soft = false,
  scrim,
  radius: explicitRadius,
  fade: explicitFade,
  ground: explicitGround,
  onRetry,
  onBadge,
  fallback,
  children,
  class: className,
  ...rest
}: ImageProps = $props();
const env = useConfig();
const radius = $derived(
  explicitRadius === undefined ? (env().defaults?.Image?.radius ?? "md") : explicitRadius,
);
const fade = $derived(
  explicitFade === undefined ? (env().defaults?.Image?.fade ?? "none") : explicitFade,
);
const ground = $derived(
  explicitGround === undefined ? (env().defaults?.Image?.ground ?? "sunken") : explicitGround,
);
let pictureElement: HTMLElement | null = $state(null);
const binding = bindController(() =>
  createImageController({
    src: () => src,
    srcSet: () => srcSet,
    placeholder: () => placeholder,
    sizes: () => sizes,
    alt: () => alt,
    ratio: () => ratio,
    fit: () => fit,
    position: () => position,
    loading: () => loading,
    priority: () => priority,
    onRetry: onRetry !== undefined ? () => onRetry?.() : undefined,
    onBadge: onBadge !== undefined ? () => onBadge?.() : undefined,
  }),
);
ImageContext.set(binding);
whileOn(
  () => binding.controller.isShown(),
  () => binding.controller.appear(pictureElement),
);
useSync(
  () => src,
  () => binding.controller.reset(),
);
/** The classes of its variants, by prop and value. */
const variants = {
  radius: {
    none: "wui-image--radius-none",
    sm: "wui-image--radius-sm",
    base: "wui-image--radius-base",
    md: "",
    lg: "wui-image--radius-lg",
    full: "wui-image--radius-full",
  },
  fade: { none: "", bottom: "wui-image--fade-bottom" },
  ground: { sunken: "", white: "wui-image--ground-white" },
} as const;
</script>

<span
  {...partProps(binding.controller.getRootProps(), rest)}
  class={[
    "wui-image",
    soft && "wui-image--soft",
    (width !== undefined) && "wui-image--sized",
    ((!(ratio !== undefined)) && (fit === "auto")) && "wui-image--natural",
    ((!(ratio !== undefined)) && (!(fit === "auto"))) && "wui-image--fill",
    variants.radius[radius],
    variants.fade[fade],
    variants.ground[ground],
    className,
  ]}
  style:--wui-image-width={cssLength(width)}
  style:--wui-image-ratio={ratio}
>
  {#if binding.controller.isShown()}
    {#if placeholder}
      <span aria-hidden="true" class="wui-image__placeholder"></span>
    {/if}<img
      {...partProps(binding.controller.getPictureProps())}
      bind:this={pictureElement}
      class="wui-image__picture"
    />
  {:else}
    <span
      {...partProps(binding.controller.getFallbackProps(), { "data-tone": ((fallbackText !== undefined) && (fallbackTone === "name")) ? imageToneOf(fallbackText) : undefined })}
      class="wui-image__fallback"
    >
      {#if fallback}
        {@render fallback()}
      {:else}
        {#if fallbackText !== undefined}
          <span
            class={[
              "wui-image__name",
              (fallbackDirection === "vertical") && "wui-image__name--vertical",
            ]}
          >
            {imageNameOf(fallbackText, fallbackDirection)}
          </span>
        {/if}
      {/if}{#if binding.controller.isFailed() && (!binding.controller.isRetryable()) && (!(fallback !== undefined || (fallbackText !== undefined)))}
        <span class="wui-image__message">
          <span class="wui-image__words">
            {stringsOf(env, "image", imageDefaults).failed}
          </span>
        </span>
      {/if}
    </span>
  {/if}{#if binding.controller.isRetryable()}
    <button {...partProps(binding.controller.getRetryProps())} class="wui-image__retry">
      <span
        class={[
          "wui-image__message",
          (fallback !== undefined || (fallbackText !== undefined)) && "wui-image__message--corner",
        ]}
      >
        <Glyph name="retry" /><span class="wui-image__words">
          {#if alt}
            <span class="wui-sr-only">
              {alt}
            </span>{" "}
          {/if}{stringsOf(env, "image", imageDefaults).retry}
        </span>
      </span>
    </button>
  {/if}{#if scrim !== undefined}
    <span class="wui-image__scrim" style:opacity={scrim}></span>
  {/if}{#if children !== undefined}
    <span {...partProps(binding.controller.getLayerProps())} class="wui-image__layer">
      {@render children?.()}
    </span>
  {/if}{#if progress}
    <span aria-hidden="true" class="wui-image__progress" style:--wui-image-progress={progress}></span>
  {/if}{#if typeof badge === "function" || ((typeof badge === "function" ? undefined : badge) !== undefined)}
    {#if onBadge !== undefined}
      <button
        {...partProps(binding.controller.getBadgeProps())}
        class={[
          "wui-image__badge",
          (badgeTone === "danger") && "wui-image__badge--danger",
        ]}
      >
        {#if typeof badge === "function"}
          {@render badge()}
        {:else}
          {(typeof badge === "function" ? undefined : badge)}
        {/if}
      </button>
    {:else}
      <span
        {...partProps(binding.controller.getBadgeProps())}
        class={[
          "wui-image__badge",
          (badgeTone === "danger") && "wui-image__badge--danger",
        ]}
      >
        {#if typeof badge === "function"}
          {@render badge()}
        {:else}
          {(typeof badge === "function" ? undefined : badge)}
        {/if}
      </span>
    {/if}
  {/if}
</span>
