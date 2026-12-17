<script lang="ts">
import { semanticPart } from "@weiui/core";
import type { VisualProps } from "./types.ts";

let { variant, size, class: className, children, ...rest }: VisualProps = $props();

const attrs = $derived({ ...rest, ...semanticPart("spinner", "root", { variant, size }) });
</script>

<span role="status" {...attrs} class={["wui-spinner", variant && `wui-spinner--${variant}`, size && `wui-spinner--${size}`, className]}></span>
