<script lang="ts">
import { semanticPart } from "@weiui/core";
import type { VisualProps } from "./types.ts";

let { variant, size, class: className, children, ...rest }: VisualProps = $props();

const attrs = $derived({ ...rest, ...semanticPart("aspectratio", "root", { variant, size }) });
</script>

<div {...attrs} class={["wui-aspectratio", variant && `wui-aspectratio--${variant}`, size && `wui-aspectratio--${size}`, className]}>{@render children?.()}</div>
