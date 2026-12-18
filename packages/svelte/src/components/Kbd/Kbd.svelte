<!-- Generated from packages/core/src/blueprint/components/kbd.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 0bf8185ab40c121e -->
<!--
@component
A key, or a shortcut, as the keyboard shows it.
-->
<script lang="ts">
import { formatShortcut, semanticPart } from "@weiui/core";
import { useWeiUI } from "../../binding/provider.svelte.ts";
import { type KbdProps } from "./types.ts";

let { shortcut, children, class: className, ...rest }: KbdProps = $props();
const env = useWeiUI();
</script>

<kbd {...semanticPart("kbd", "root")} {...rest} class={["wui-kbd", className]}>
  {#if shortcut !== undefined}
    <span aria-hidden="true">
      {formatShortcut(shortcut, env.platform(), env.strings("kbd"), env.format())?.text}
    </span><span class="wui-sr-only">
      {formatShortcut(shortcut, env.platform(), env.strings("kbd"), env.format())?.label}
    </span>
  {:else}
    {@render children?.()}
  {/if}
</kbd>
