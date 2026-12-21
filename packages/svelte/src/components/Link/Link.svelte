<!-- Generated from packages/core/src/blueprint/components/link.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 1507d397b8eef89f -->
<script lang="ts">
import { isExternalHref, semanticPart } from "@weiui/core";
import { type LinkProps } from "./types.ts";

let {
  href,
  external,
  underline = "always",
  showExternalIcon = true,
  children,
  child,
  class: className,
  ...rest
}: LinkProps = $props();
</script>

{#if child}
  {@render child({ props: { ...semanticPart("link", "root"), ...rest, href: href, "data-external": (external ?? isExternalHref(href)) ? "" : undefined, "data-underline": underline, target: (external ?? isExternalHref(href)) ? "_blank" : undefined, rel: (external ?? isExternalHref(href)) ? "noopener noreferrer" : undefined, class: ["wui-link", className] } })}
{:else}
  <a
    {...semanticPart("link", "root")}
    {...rest}
    href={href}
    data-external={(external ?? isExternalHref(href)) ? "" : undefined}
    data-underline={underline}
    target={(external ?? isExternalHref(href)) ? "_blank" : undefined}
    rel={(external ?? isExternalHref(href)) ? "noopener noreferrer" : undefined}
    class={["wui-link", className]}
  >
    {@render children?.()}{#if (external ?? isExternalHref(href)) && showExternalIcon}
      <span aria-hidden="true" class="wui-link__external-icon">
        ↗
      </span>
    {/if}
  </a>
{/if}
