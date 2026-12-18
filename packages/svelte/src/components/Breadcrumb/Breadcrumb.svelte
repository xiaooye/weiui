<!-- Generated from packages/core/src/blueprint/components/breadcrumb.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 32d75e9aa51b1e8a -->
<script lang="ts">
import { semanticPart } from "@weiui/core";
import { Registry } from "../../binding/collection.svelte.ts";
import { useWeiUI } from "../../binding/provider.svelte.ts";
import { BreadcrumbContext, BreadcrumbRegistry } from "./context.ts";
import { type BreadcrumbProps } from "./types.ts";

let { maxItems, children, class: className, ...rest }: BreadcrumbProps = $props();
const env = useWeiUI();
BreadcrumbContext.set({
  get maxItems() {
    return maxItems;
  },
});
const registry = new Registry();
BreadcrumbRegistry.set(registry);
</script>

<nav
  aria-label={env.strings("breadcrumb")?.label}
  {...semanticPart("breadcrumb", "root")}
  {...rest}
  class={["wui-breadcrumb", className]}
>
  <ol class="wui-breadcrumb__list">
    {@render children?.()}
  </ol>
</nav>
