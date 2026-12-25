<!-- Generated from packages/core/src/blueprint/components/app-shell.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 35f251bb961a8bf5 -->
<!--
@component
What opens beside the content, or over it. It takes the whole content where there is no room for both. Name it with `label`: what it covers is out of reach until it closes. The row at its top holds the way back (`onBack`) and the `bar`; without either there is none.
-->
<script lang="ts">
import { appShellStrings as appShellDefaults } from "@weiui/core";
import { stringsOf, useConfig } from "../../binding/config.svelte.ts";
import { partProps } from "../../binding/core.svelte.ts";
import Glyph from "../../binding/Glyph.svelte";
import { useSync } from "../../binding/page.svelte.ts";
import { AppShellContext } from "./context.ts";
import { type AppShellPaneProps } from "./types.ts";

let {
  open = false,
  kind = "side",
  level = 1,
  label,
  backLabel,
  flush = false,
  onBack,
  bar,
  children,
  class: className,
  ...rest
}: AppShellPaneProps = $props();
const env = useConfig();
const root = AppShellContext.get("AppShellPane");
let paneElement: HTMLElement | null = $state(null);
useSync(
  () => [open, kind, level],
  () => root.controller.placePane(paneElement, { kind: kind, level: level }),
);
</script>

{#if open}
  <section
    {...partProps(root.controller.getPaneProps({ kind: kind, level: level, label: label }), rest)}
    bind:this={paneElement}
    class={[
      "wui-app-shell__pane",
      flush && "wui-app-shell__pane--flush",
      className,
    ]}
  >
    {#if (!(kind === "stay")) && (onBack !== undefined || bar !== undefined)}
      <div {...partProps(root.controller.getPaneBarProps())} class="wui-app-shell__pane-bar">
        {#if onBack !== undefined}
          <button
            {...partProps(root.controller.getPaneBackProps(() => onBack?.()))}
            class="wui-app-shell__pane-back"
          >
            <Glyph name="chevron-left" /><span class="wui-app-shell__pane-back-label">
              {backLabel ?? stringsOf(env, "appShell", appShellDefaults).back}
            </span>
          </button>
        {/if}{@render bar?.()}
      </div>
    {/if}<div {...partProps(root.controller.getPaneBodyProps())} class="wui-app-shell__pane-body">
      {@render children?.()}
    </div>
  </section>
{/if}
