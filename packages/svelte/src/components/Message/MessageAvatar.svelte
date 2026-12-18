<!-- Generated from packages/core/src/blueprint/components/ai/message.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated a2abcfbf0ecb69a8 -->
<!--
@component
Decoration beside the author: an image (`src`, with `alt=""`: the name is in the author part), or initials or an icon as content.
-->
<script lang="ts">
import { partProps } from "../../binding/core.svelte.ts";
import { MessageContext } from "./context.ts";
import { type MessageAvatarProps } from "./types.ts";

let { src, children, class: className, ...rest }: MessageAvatarProps = $props();
const root = MessageContext.get("MessageAvatar");
</script>

{#if src !== undefined}
  <img
    {...partProps(root.controller.getAvatarProps(true), { ...rest, src: src })}
    class={[className]}
  />
{:else}
  <div {...partProps(root.controller.getAvatarProps(false), rest)} class={[className]}>
    {@render children?.()}
  </div>
{/if}
