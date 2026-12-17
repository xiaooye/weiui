<script lang="ts">
import { semanticPart } from "@weiui/core";
import type { VisualProps } from "./types.ts";

let { variant, size, class: className, children, ...rest }: VisualProps = $props();

const attrs = $derived({ ...rest, ...semanticPart("divider", "root", { variant, size }) });
</script>

<hr {...attrs} class={["wui-divider", variant && `wui-divider--${variant}`, size && `wui-divider--${size}`, className]} />
