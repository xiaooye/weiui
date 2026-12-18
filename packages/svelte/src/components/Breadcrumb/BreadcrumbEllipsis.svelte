<!-- Generated from packages/core/src/blueprint/components/breadcrumb.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 20e19ab374be492c -->
<!--
@component
The item in place of those left out.
-->
<script lang="ts">
import { breadcrumbStrings as breadcrumbDefaults } from "@weiui/core";
import { stringsOf, useConfig } from "../../binding/config.svelte.ts";
import { type BreadcrumbEllipsisProps } from "./types.ts";

let { class: className, ...rest }: BreadcrumbEllipsisProps = $props();
const env = useConfig();
</script>

<li
  aria-label={stringsOf(env, "breadcrumb", breadcrumbDefaults)?.more}
  {...rest}
  class={["wui-breadcrumb__ellipsis", className]}
>
  <span aria-hidden="true">
    …
  </span>
</li>
