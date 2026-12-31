<!-- Generated from packages/core/src/blueprint/components/prose.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 4c896096928a2a73 -->
<script lang="ts">
import { createProseController, cssLength, proseFontSize } from "@weiui/core";
import { useConfig } from "../../binding/config.svelte.ts";
import { bindController, partProps } from "../../binding/core.svelte.ts";
import { useSync, whileOn } from "../../binding/page.svelte.ts";
import { ProseContext } from "./context.ts";
import { type ProseProps } from "./types.ts";

let {
  mark,
  phrases,
  onPhrase,
  wrap,
  fontFamily,
  leading,
  size = "base",
  measure,
  indent = false,
  children,
  selection,
  class: className,
  ...rest
}: ProseProps = $props();
const env = useConfig();
let elementElement: HTMLElement | null = $state(null);
const binding = bindController(
  () =>
    createProseController({
      mark: () => mark,
      phrases: () => phrases,
      get onPhrase() {
        return onPhrase;
      },
      locale: () => env().locale,
      strings: () => env().strings?.prose,
    }),
  (controller) => controller.clearMark(),
);
ProseContext.set(binding);
useSync(
  () => binding.controller.getMark(),
  () => binding.controller.drawMark(elementElement),
);
whileOn(
  () => selection !== undefined,
  () => binding.controller.watchSelection(elementElement),
);
</script>

<div
  {...partProps(binding.controller.getRootProps(), rest)}
  bind:this={elementElement}
  class={[
    "wui-prose",
    (size === "base") && "wui-prose--base",
    (size === "xl") && "wui-prose--xl",
    indent && "wui-prose--indent",
    (wrap === "anywhere") && "wui-wrap-anywhere",
    (wrap === "pre-wrap") && "wui-wrap-pre",
    (measure !== undefined) && "wui-prose--measure",
    (fontFamily !== undefined) && fontFamily !== undefined && `wui-prose--font-${fontFamily}`,
    (leading !== undefined) && leading !== undefined && `wui-prose--leading-${leading}`,
    className,
  ]}
  style:--wui-prose-size={proseFontSize(size)}
  style:--wui-prose-measure={cssLength(measure)}
>
  {@render children?.()}{#if selection !== undefined && binding.controller.isSelectionShown()}
    <div {...partProps(binding.controller.getSelectionProps())} class="wui-prose__selection">
      {@render selection?.({ text: binding.controller.getSelectedText() })}
    </div>
  {/if}
</div>
