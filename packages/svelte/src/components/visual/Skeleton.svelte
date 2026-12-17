<script lang="ts">
import { semanticPart } from "@weiui/core";
import type { VisualProps } from "./types.ts";

let { variant, size, class: className, children, ...rest }: VisualProps = $props();

const attrs = $derived({ ...rest, ...semanticPart("skeleton", "root", { variant, size }) });
</script>

<div {...attrs} class={["wui-skeleton", variant && `wui-skeleton--${variant}`, size && `wui-skeleton--${size}`, className]}></div>
