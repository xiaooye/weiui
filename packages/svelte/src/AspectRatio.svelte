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
let attrs = $derived({ ...rest, ...semanticPart("aspectratio", "root", { variant, size }) });
</script><div {...attrs} class="wui-aspectratio {className ?? ''}">{@render children?.()}</div>
