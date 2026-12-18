<!-- Generated from packages/core/src/blueprint/components/avatar.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 441a0f8c720962ed -->
<!--
@component
Its picture, written out.
-->
<script lang="ts">
import { type AvatarImageProps } from "./types.ts";

let { class: className, ...rest }: AvatarImageProps = $props();
</script>

<img alt="" {...rest} class={["wui-avatar__image", className]} />
