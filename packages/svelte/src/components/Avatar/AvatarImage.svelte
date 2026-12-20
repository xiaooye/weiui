<!-- Generated from packages/core/src/blueprint/components/avatar.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated a8966f83080497f7 -->
<!--
@component
Its picture, written out.
-->
<script lang="ts">
import { diagnosed } from "../../binding/diagnostics.svelte.ts";
import { type AvatarImageProps } from "./types.ts";

let { alt, class: className, ...rest }: AvatarImageProps = $props();
</script>

<img
  {...rest}
  alt={alt ?? ""}
  data-alt-missing={(alt !== undefined) ? undefined : ""}
  class={["wui-avatar__image", className]}
  {@attach diagnosed({"image":"AvatarImage"})}
/>
