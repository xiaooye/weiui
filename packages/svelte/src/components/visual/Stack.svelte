<script lang="ts">
import { semanticPart } from "@weiui/core";
import type { VisualProps } from "./types.ts";

let { variant, size, class: className, children, ...rest }: VisualProps = $props();

const attrs = $derived({ ...rest, ...semanticPart("stack", "root", { variant, size }) });
</script>

<div {...attrs} class={["wui-stack", variant && `wui-stack--${variant}`, size && `wui-stack--${size}`, className]}>{@render children?.()}</div>
