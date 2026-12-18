<!-- Generated from packages/core/src/blueprint/components/ai/message-feedback.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated c218b14ba5e01ddd -->
<!--
@component
The reason form: ready-made reasons as toggle buttons, a comment, and Send. Shown when asked for.
-->
<script lang="ts">
import { partProps } from "../../binding/core.svelte.ts";
import { MessageFeedbackContext } from "./context.ts";
import { type MessageFeedbackReasonsProps } from "./types.ts";

let { class: className, ...rest }: MessageFeedbackReasonsProps = $props();
const root = MessageFeedbackContext.get("MessageFeedbackReasons");
</script>

{#if !root.controller.getFormProps()?.attributes?.hidden}
  <div {...partProps(root.controller.getFormProps(), rest)} class={[className]}>
    <p {...partProps(root.controller.getReasonLabelProps())}>
      {root.controller.getTexts()?.reasonLabel}
    </p>{#if root.controller.getReasons()?.length}
      <div {...partProps(root.controller.getReasonsProps())}>
        {#each root.controller.getReasons() as reason (reason?.value)}
          <button {...partProps(root.controller.getReasonProps(reason?.value))}>
            {reason?.label}
          </button>
        {/each}
      </div>
    {/if}{#if !root.controller.getCommentProps()?.attributes?.hidden}
      <textarea {...partProps(root.controller.getCommentProps())}></textarea>
    {/if}<button {...partProps(root.controller.getSubmitProps())}>
      {root.controller.getTexts()?.submit}
    </button>
  </div>
{/if}
