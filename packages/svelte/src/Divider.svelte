<script lang="ts">import { semanticPart } from "@weiui/core";

let {
  variant,
  size,
  class: className,
  ...rest
} = $props<{ variant?: string; size?: string; class?: string; [key: string]: unknown }>();
let attrs = $derived({ ...rest, ...semanticPart("divider", "root", { variant, size }) });
</script><hr {...attrs} class="wui-divider {className ?? ''}" />
