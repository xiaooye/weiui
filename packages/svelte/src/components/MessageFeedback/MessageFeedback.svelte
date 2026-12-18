<!-- Generated from packages/core/src/blueprint/components/ai/message-feedback.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 56c26e0522348581 -->
<!--
@component
Its buttons are named "Good response" and "Bad response"; the `upIcon` and `downIcon` slots replace their icons, its content the reason form.
-->
<script lang="ts">
import {
  createMessageFeedbackController,
  type FeedbackValue,
  type MessageFeedbackSubmission,
} from "@weiui/core/ai";
import { bindController, ownerModel, partProps } from "../../binding/core.svelte.ts";
import { useWeiUI } from "../../binding/provider.svelte.ts";
import { MessageFeedbackContext } from "./context.ts";
import MessageFeedbackReasons from "./MessageFeedbackReasons.svelte";
import { type MessageFeedbackProps } from "./types.ts";

let {
  id,
  value = $bindable(),
  defaultValue,
  reasons,
  askReasonFor = "down",
  comment = true,
  onValueChange,
  onSubmit,
  upIcon,
  downIcon,
  children,
  class: className,
  ...rest
}: MessageFeedbackProps = $props();
const env = useWeiUI();
const generatedId = $props.id();
const valueModel = ownerModel(
  () => value,
  (next) => (value = next),
);
const binding = bindController(() =>
  createMessageFeedbackController({
    id: id ?? generatedId,
    value: () => valueModel.current,
    defaultValue: defaultValue,
    onValueChange: (next) => {
      const value = next;
      valueModel.set(value);
      onValueChange?.(value);
    },
    reasons: () => reasons,
    askReasonFor: () => askReasonFor,
    comment: () => comment,
    onSubmit: (submission: MessageFeedbackSubmission) => onSubmit?.(submission),
    strings: () => env.strings("ai"),
    locale: () => env.locale(),
    announcer: env.announcer(),
    reducedMotion: () => env.reducedMotion(),
  }),
);
MessageFeedbackContext.set(binding);
</script>

<div {...partProps(binding.controller.getRootProps(), rest)} class={[className]}>
  <button {...partProps(binding.controller.getUpProps())}>
    <span aria-hidden="true">
      {#if upIcon}
        {@render upIcon()}
      {:else}
        👍
      {/if}
    </span>
  </button><button {...partProps(binding.controller.getDownProps())}>
    <span aria-hidden="true">
      {#if downIcon}
        {@render downIcon()}
      {:else}
        👎
      {/if}
    </span>
  </button>{#if children}
    {@render children()}
  {:else}
    <MessageFeedbackReasons />
  {/if}{#if !binding.controller.getThanksProps()?.attributes?.hidden}
    <p {...partProps(binding.controller.getThanksProps())}>
      {binding.controller.getTexts()?.thanks}
    </p>
  {/if}
</div>
