<script lang="ts">
import { semanticPart } from "@weiui/core";
import type { ButtonProps } from "./types.ts";

let { variant, size, class: className, children, ...rest }: ButtonProps = $props();

const attrs = $derived({ ...rest, ...semanticPart("button", "root", { variant, size }) });
</script>

<button type="button" {...attrs} class={["wui-button", variant && `wui-button--${variant}`, size && `wui-button--${size}`, className]}>{@render children?.()}</button>
