<!-- Generated from packages/core/src/blueprint/components/breadcrumb.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 1328c1e92ec26c16 -->
<!--
@component
A page of the trail: a link to it, or, for the current page, its name.
-->
<script lang="ts">
import { trailEllipsisAfter, trailShows } from "@weiui/core";
import { register } from "../../binding/collection.svelte.ts";
import BreadcrumbEllipsis from "./BreadcrumbEllipsis.svelte";
import { BreadcrumbContext, BreadcrumbRegistry } from "./context.ts";
import { type BreadcrumbItemProps } from "./types.ts";

let { active = false, lines, children, class: className, ...rest }: BreadcrumbItemProps = $props();
const breadcrumbContext = BreadcrumbContext.optional();
let itemElement: HTMLElement | null = $state(null);
const registration = register(BreadcrumbRegistry.optional(), "item");
</script>

{#if trailShows(registration.kinds(), registration.index(), breadcrumbContext?.maxItems)}
  <li
    {...rest}
    aria-current={active ? "page" : undefined}
    bind:this={itemElement}
    class={[
      "wui-breadcrumb__item",
      (lines !== undefined) && "wui-truncate",
      className,
    ]}
    {@attach registration.attach}
  >
    {@render children?.()}
  </li>
{/if}{#if trailEllipsisAfter(registration.kinds(), registration.index(), breadcrumbContext?.maxItems)}
  <BreadcrumbEllipsis />
{/if}
