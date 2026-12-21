<!-- Generated from packages/core/src/blueprint/components/breadcrumb.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 23c24c879710a837 -->
<script lang="ts">
import { breadcrumbStrings as breadcrumbDefaults, semanticPart } from "@weiui/core";
import { Registry } from "../../binding/collection.svelte.ts";
import { stringsOf, useConfig } from "../../binding/config.svelte.ts";
import { BreadcrumbContext, BreadcrumbRegistry } from "./context.ts";
import { type BreadcrumbProps } from "./types.ts";

let { maxItems, children, class: className, ...rest }: BreadcrumbProps = $props();
const env = useConfig();
BreadcrumbContext.set({
  get maxItems() {
    return maxItems;
  },
});
const registry = new Registry();
BreadcrumbRegistry.set(registry);
</script>

<nav
  aria-label={stringsOf(env, "breadcrumb", breadcrumbDefaults)?.label}
  {...semanticPart("breadcrumb", "root")}
  {...rest}
  class={["wui-breadcrumb", className]}
>
  <ol class="wui-breadcrumb__list">
    {@render children?.()}
  </ol>
</nav>
