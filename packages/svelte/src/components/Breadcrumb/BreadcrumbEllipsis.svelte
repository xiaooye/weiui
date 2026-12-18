<!-- Generated from packages/core/src/blueprint/components/breadcrumb.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 7d12de72717c34da -->
<!--
@component
The item in place of those left out.
-->
<script lang="ts">
import { useWeiUI } from "../../binding/provider.svelte.ts";
import { type BreadcrumbEllipsisProps } from "./types.ts";

let { class: className, ...rest }: BreadcrumbEllipsisProps = $props();
const env = useWeiUI();
</script>

<li
  aria-label={env.strings("breadcrumb")?.more}
  {...rest}
  class={["wui-breadcrumb__ellipsis", className]}
>
  <span aria-hidden="true">
    …
  </span>
</li>
