<script lang="ts">import { semanticPart } from "@weiui/core";
import type { Snippet } from "svelte";

let {
  children,
  variant,
  size,
  class: className,
  ...rest
} = $props<{
  children?: Snippet;
  variant?: string;
  size?: string;
  class?: string;
  [key: string]: unknown;
}>();
let attrs = $derived({ ...rest, ...semanticPart("stack", "root", { variant, size }) });
</script><div {...attrs} class="wui-stack {className ?? ''}">{@render children?.()}</div>
