<!-- Generated from packages/core/src/blueprint/components/kbd.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 44af2cb3d5dfd598 -->
<!--
@component
A key, or a shortcut, as the keyboard shows it.
-->
<script lang="ts">
import { formatFor, formatShortcut, kbdStrings as kbdDefaults, semanticPart } from "@weiui/core";
import { stringsOf, useConfig, usePlatform } from "../../binding/config.svelte.ts";
import { type KbdProps } from "./types.ts";

let { shortcut, children, class: className, ...rest }: KbdProps = $props();
const env = useConfig();
const envPlatform = usePlatform();
</script>

<kbd {...semanticPart("kbd", "root")} {...rest} class={["wui-kbd", className]}>
  {#if shortcut !== undefined}
    <span aria-hidden="true">
      {formatShortcut(shortcut, envPlatform(), stringsOf(env, "kbd", kbdDefaults), formatFor(env().locale))?.text}
    </span><span class="wui-sr-only">
      {formatShortcut(shortcut, envPlatform(), stringsOf(env, "kbd", kbdDefaults), formatFor(env().locale))?.label}
    </span>
  {:else}
    {@render children?.()}
  {/if}
</kbd>
