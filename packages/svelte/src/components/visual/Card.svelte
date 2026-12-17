<script lang="ts">
import { semanticPart } from "@weiui/core";
import type { VisualProps } from "./types.ts";

let { variant, size, class: className, children, ...rest }: VisualProps = $props();

const attrs = $derived({ ...rest, ...semanticPart("card", "root", { variant, size }) });
</script>

<div {...attrs} class={["wui-card", variant && `wui-card--${variant}`, size && `wui-card--${size}`, className]}>{@render children?.()}</div>
