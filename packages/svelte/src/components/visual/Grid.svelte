<script lang="ts">
import { semanticPart } from "@weiui/core";
import type { VisualProps } from "./types.ts";

let { variant, size, class: className, children, ...rest }: VisualProps = $props();

const attrs = $derived({ ...rest, ...semanticPart("grid", "root", { variant, size }) });
</script>

<div {...attrs} class={["wui-grid", variant && `wui-grid--${variant}`, size && `wui-grid--${size}`, className]}>{@render children?.()}</div>
