<!-- Generated from packages/core/src/blueprint/components/search-input.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated cf9b6c6744d592b5 -->
<!--
@component
An Input for searching: of type `search`, with a magnifier before it, and clearable unless `clearable` is false. It takes every other prop of Input.
-->
<script lang="ts">
import Glyph from "../../binding/Glyph.svelte";
import Input from "../Input/Input.svelte";
import { type SearchInputProps } from "./types.ts";

let { clearable, class: className, ...rest }: SearchInputProps = $props();
</script>

<Input {...rest} class={className} type="search" clearable={clearable ?? true}>
  {#snippet startAddon()}
    <Glyph name="search" />
  {/snippet}
</Input>
