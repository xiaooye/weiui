<!-- Generated from packages/core/src/blueprint/components/tabs.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 504b40560fc056b9 -->
<!--
@component
The list of tabs: name it with `aria-label` or `aria-labelledby`, on it or on the tabs.
-->
<script lang="ts">
import { keepTabInView } from "@weiui/core";
import { useConfig } from "../../binding/config.svelte.ts";
import { attachment, partProps } from "../../binding/core.svelte.ts";
import { whileOn } from "../../binding/page.svelte.ts";
import { TabsContext } from "./context.ts";
import { type TabsListProps } from "./types.ts";

let {
  overflow: explicitOverflow,
  children,
  child,
  "aria-label": ariaLabelAttribute,
  "aria-labelledby": ariaLabelledbyAttribute,
  "aria-describedby": ariaDescribedbyAttribute,
  class: className,
  ...rest
}: TabsListProps = $props();
const env = useConfig();
const overflow = $derived(
  explicitOverflow === undefined
    ? (env().defaults?.TabsList?.overflow ?? "wrap")
    : explicitOverflow,
);
const root = TabsContext.get("TabsList");
let listElement: HTMLElement | null = $state(null);
whileOn(
  () => overflow === "scroll",
  () => keepTabInView(listElement),
);
/** The classes of its variants, by prop and value. */
const variants = { overflow: { wrap: "", scroll: "wui-tabs__list--scroll" } } as const;
</script>

{#if child}
  {@render child({ props: { ...partProps(root.controller.getListProps(), { "aria-label": ariaLabelAttribute ?? (root.ariaLabelAttribute ?? undefined), "aria-labelledby": ariaLabelledbyAttribute ?? (((ariaLabelAttribute ?? undefined) !== undefined) ? undefined : (root.ariaLabelledbyAttribute ?? undefined)), "aria-describedby": ariaDescribedbyAttribute ?? (root.ariaDescribedbyAttribute ?? undefined), ...rest }), ...attachment((element) => {
  listElement = element as HTMLElement;
  return () => {
  listElement = null;
  };
  }), class: [
    "wui-tabs__list",
    (root.variant === "plain") && "wui-tabs__list--plain",
    variants.overflow[overflow],
    className,
  ] } })}
{:else}
  <div
    {...partProps(root.controller.getListProps(), { "aria-label": ariaLabelAttribute ?? (root.ariaLabelAttribute ?? undefined), "aria-labelledby": ariaLabelledbyAttribute ?? (((ariaLabelAttribute ?? undefined) !== undefined) ? undefined : (root.ariaLabelledbyAttribute ?? undefined)), "aria-describedby": ariaDescribedbyAttribute ?? (root.ariaDescribedbyAttribute ?? undefined), ...rest })}
    bind:this={listElement}
    class={[
      "wui-tabs__list",
      (root.variant === "plain") && "wui-tabs__list--plain",
      variants.overflow[overflow],
      className,
    ]}
  >
    {@render children?.()}
  </div>
{/if}
