<script lang="ts">
import { semanticPart } from "@weiui/core";
import type { VisualProps } from "./types.ts";

let { variant, size, class: className, children, ...rest }: VisualProps = $props();

const attrs = $derived({ ...rest, ...semanticPart("container", "root", { variant, size }) });
</script>

<div {...attrs} class={["wui-container", variant && `wui-container--${variant}`, size && `wui-container--${size}`, className]}>{@render children?.()}</div>
