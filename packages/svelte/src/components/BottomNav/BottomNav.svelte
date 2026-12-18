<!-- Generated from packages/core/src/blueprint/components/bottom-nav.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 9efd936a2ea0bdb6 -->
<script lang="ts">
import { bottomNavStrings as bottomNavDefaults, semanticPart } from "@weiui/core";
import { untrack } from "svelte";
import { stringsOf, useConfig } from "../../binding/config.svelte.ts";
import { ownerModel } from "../../binding/core.svelte.ts";
import { BottomNavContext } from "./context.ts";
import { type BottomNavProps } from "./types.ts";

let {
  showLabels = "always",
  value = $bindable(),
  defaultValue,
  onValueChange,
  children,
  child,
  class: className,
  ...rest
}: BottomNavProps = $props();
const env = useConfig();
const valueModel = ownerModel(
  () => value,
  (next) => (value = next),
);
let ownValue = $state(untrack(() => defaultValue));
BottomNavContext.set({
  get value() {
    return valueModel.current ?? ownValue;
  },
  setValue: (next: string) => {
    ownValue = next;
    valueModel.set(next);
    onValueChange?.(next);
  },
});
</script>

{#if child}
  {@render child({ props: { "aria-label": stringsOf(env, "bottomNav", bottomNavDefaults)?.label, ...semanticPart("bottom-nav", "root"), ...rest, "data-show-labels": showLabels, class: ["wui-bottom-nav", className] } })}
{:else}
  <nav
    aria-label={stringsOf(env, "bottomNav", bottomNavDefaults)?.label}
    {...semanticPart("bottom-nav", "root")}
    {...rest}
    data-show-labels={showLabels}
    class={["wui-bottom-nav", className]}
  >
    {@render children?.()}
  </nav>
{/if}
