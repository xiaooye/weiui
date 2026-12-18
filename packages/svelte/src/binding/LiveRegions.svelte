<!--
@component
An announcer's two live regions, on the page from the start (the server's too), so that the first
announcement is heard: what a provider that made or was given an announcer renders.
-->
<script lang="ts">
import type { Announcer } from "@weiui/core/ai";
import { untrack } from "svelte";
import { partProps } from "./core.svelte.ts";

let { announcer }: { announcer: Announcer } = $props();

let spoken = $state(untrack(() => announcer.getState()));
$effect(() => announcer.subscribe((next) => (spoken = next)));
</script>

<div {...partProps(announcer.getPoliteProps())} class="wui-sr-only">{spoken.polite}</div><div
  {...partProps(announcer.getAssertiveProps())}
  class="wui-sr-only">{spoken.assertive}</div
>
