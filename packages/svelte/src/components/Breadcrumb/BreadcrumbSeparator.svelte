<!-- Generated from packages/core/src/blueprint/components/breadcrumb.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated de333d93002f88ec -->
<!--
@component
What is drawn between two items: left out of the accessibility tree.
-->
<script lang="ts">
import { trailEllipsisAfter, trailShows } from "@weiui/core";
import { register } from "../../binding/collection.svelte.ts";
import BreadcrumbEllipsis from "./BreadcrumbEllipsis.svelte";
import { BreadcrumbContext, BreadcrumbRegistry } from "./context.ts";
import { type BreadcrumbSeparatorProps } from "./types.ts";

let { children, class: className, ...rest }: BreadcrumbSeparatorProps = $props();
const breadcrumbContext = BreadcrumbContext.optional();
let separatorElement: HTMLElement | null = $state(null);
const registration = register(BreadcrumbRegistry.optional(), "separator");
</script>

{#if trailShows(registration.kinds(), registration.index(), breadcrumbContext?.maxItems)}
  <span
    {...rest}
    aria-hidden="true"
    bind:this={separatorElement}
    class={["wui-breadcrumb__separator", className]}
    {@attach registration.attach}
  >
    {#if children}
      {@render children()}
    {:else}
      /
    {/if}
  </span>
{/if}{#if trailEllipsisAfter(registration.kinds(), registration.index(), breadcrumbContext?.maxItems)}
  <BreadcrumbEllipsis />
{/if}
