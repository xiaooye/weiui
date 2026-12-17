<script lang="ts">
import { semanticPart } from "@weiui/core";
import type { VisualProps } from "./types.ts";

let { variant, size, class: className, children, ...rest }: VisualProps = $props();

const attrs = $derived({ ...rest, ...semanticPart("badge", "root", { variant, size }) });
</script>

<span {...attrs} class={["wui-badge", variant && `wui-badge--${variant}`, size && `wui-badge--${size}`, className]}>{@render children?.()}</span>
