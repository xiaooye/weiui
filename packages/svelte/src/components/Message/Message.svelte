<!-- Generated from packages/core/src/blueprint/components/ai/message.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 28c4a8649e8d6e3b -->
<!--
@component
Give it its place among the loaded messages (`index`, from 0) inside a MessageList: the list's position, Tab stop and keys are on it.
-->
<script lang="ts">
import { createMessageController } from "@weiui/core/ai";
import { bindController, partProps, share } from "../../binding/core.svelte.ts";
import { useSync, whileOn } from "../../binding/page.svelte.ts";
import { useWeiUI } from "../../binding/provider.svelte.ts";
import { MessageListContext } from "../MessageList/context.ts";
import { MessageContext } from "./context.ts";
import { type MessageProps } from "./types.ts";

let {
  id,
  role,
  status = "complete",
  authorName,
  error,
  index,
  announce,
  children,
  child,
  class: className,
  ...rest
}: MessageProps = $props();
const env = useWeiUI();
const generatedId = $props.id();
const messageListContext = MessageListContext.optional();
const binding = bindController(() =>
  createMessageController({
    id: id ?? generatedId,
    role: () => role,
    status: () => status,
    authorName: () => authorName,
    error: () => error,
    announce: () => announce ?? env.announce(),
    list: () => messageListContext?.controller,
    index: () => index,
    strings: () => env.strings("ai"),
    locale: () => env.locale(),
    announcer: env.announcer(),
    reducedMotion: () => env.reducedMotion(),
  }),
);
MessageContext.set(
  share(binding, {
    get role() {
      return role;
    },
  }),
);
useSync(
  () => status,
  (value) => binding.controller.syncStatus(value),
);
whileOn(
  () => true,
  () => binding.controller.placed(),
);
</script>

{#if child}
  {@render child({ props: { ...partProps(binding.controller.getRootProps(), rest), class: [className] } })}
{:else}
  <article {...partProps(binding.controller.getRootProps(), rest)} class={[className]}>
    {@render children?.()}
  </article>
{/if}
