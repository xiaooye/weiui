<script lang="ts">
import { semanticPart } from "@weiui/core";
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
let attrs = $derived({ ...rest, ...semanticPart("button", "root", { variant, size }) });
</script>
<button {...attrs} class="wui-button {className ?? ''}">{@render children?.()}</button>
