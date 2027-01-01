<!-- Generated from packages/core/src/blueprint/components/app-shell.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 658a6e0f1f88d04b -->
<!--
@component
The places of a page, such as its sources: a column beside the content, or one row over it. On a phone the row is written in the content, under the title of the page (in AppShellMain): it stays at the top as the page goes on, and steps aside with the dock. The current one is kept in view.
-->
<script lang="ts">
import { partProps, withListener } from "../../binding/core.svelte.ts";
import Glyph from "../../binding/Glyph.svelte";
import { useSync } from "../../binding/page.svelte.ts";
import { AppShellContext, AppShellIndexContext } from "./context.ts";
import { type AppShellIndexProps } from "./types.ts";

let {
  presentation = "auto",
  expandLabel,
  onExpand,
  children,
  end,
  class: className,
  ...rest
}: AppShellIndexProps = $props();
const root = AppShellContext.get("AppShellIndex");
let indexElement: HTMLElement | null = $state(null);
AppShellIndexContext.set({
  get presentation() {
    return presentation;
  },
});
useSync(
  () => presentation,
  () => root.controller.placeIndex(indexElement, presentation),
);
</script>

<nav
  {...partProps(root.controller.getIndexProps(presentation), rest)}
  bind:this={indexElement}
  class={["wui-app-shell__index", className]}
>
  <div {...partProps(root.controller.getIndexListProps())} class="wui-app-shell__index-list">
    {@render children?.()}
  </div>{#if onExpand !== undefined}
    <button
      {...partProps(root.controller.getIndexExpandProps(expandLabel), withListener({}, "onclick", (event: Event) => {
      if (event.defaultPrevented) return;
      onExpand?.();
      }))}
      class="wui-app-shell__index-expand"
    >
      <Glyph name="chevron-up" />
    </button>
  {/if}{#if end !== undefined}
    <div {...partProps(root.controller.getIndexEndProps())} class="wui-app-shell__index-end">
      {@render end?.()}
    </div>
  {/if}
</nav>
