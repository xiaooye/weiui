<!-- Generated from packages/core/src/blueprint/components/ai/code-block.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 1d923b83f99e5a5d -->
<!--
@component
Without content it renders the whole block: a header with the language, Copy and Wrap, then the code.
-->
<script lang="ts">
import { createCodeBlockController } from "@weiui/core/ai";
import { useConfig, useReducedMotion } from "../../binding/config.svelte.ts";
import { bindController, ownerModel, partProps, share } from "../../binding/core.svelte.ts";
import CodeBlockCode from "./CodeBlockCode.svelte";
import CodeBlockCopy from "./CodeBlockCopy.svelte";
import CodeBlockHeader from "./CodeBlockHeader.svelte";
import CodeBlockLanguage from "./CodeBlockLanguage.svelte";
import CodeBlockWrap from "./CodeBlockWrap.svelte";
import { CodeBlockContext } from "./context.ts";
import { type CodeBlockProps } from "./types.ts";

let {
  id,
  code,
  language,
  streaming = false,
  wrap = $bindable(),
  defaultWrap = false,
  highlight,
  copyText,
  copiedDuration = 2000,
  onWrapChange,
  onCopy,
  children,
  "aria-label": ariaLabelAttribute,
  "aria-labelledby": ariaLabelledbyAttribute,
  "aria-describedby": ariaDescribedbyAttribute,
  class: className,
  ...rest
}: CodeBlockProps = $props();
const env = useConfig();
const envReducedMotion = useReducedMotion();
const generatedId = $props.id();
const wrapModel = ownerModel(
  () => wrap,
  (next) => (wrap = next),
);
const binding = bindController(
  () =>
    createCodeBlockController({
      id: id ?? generatedId,
      code: () => code,
      language: () => language,
      streaming: () => streaming,
      wrap: () => wrapModel.current,
      defaultWrap: defaultWrap,
      onWrapChange: (next) => {
        const value = next;
        wrapModel.set(value);
        onWrapChange?.(value);
      },
      get highlight() {
        return highlight;
      },
      get copyText() {
        return copyText;
      },
      copiedDuration: copiedDuration,
      onCopy: onCopy !== undefined ? (text: string) => onCopy?.(text) : undefined,
      strings: () => env().strings?.ai,
      locale: () => env().locale,
      announcer: env().announcer,
      reducedMotion: () => envReducedMotion(),
    }),
  (controller) => controller.dispose(),
);
CodeBlockContext.set(
  share(binding, {
    get ariaDescribedbyAttribute() {
      return ariaDescribedbyAttribute;
    },
    get ariaLabelAttribute() {
      return ariaLabelAttribute;
    },
    get ariaLabelledbyAttribute() {
      return ariaLabelledbyAttribute;
    },
  }),
);
</script>

<div {...partProps(binding.controller.getRootProps(), rest)} class={[className]}>
  {#if children}
    {@render children()}
  {:else}
    <CodeBlockHeader>
      <CodeBlockLanguage /><CodeBlockCopy /><CodeBlockWrap />
    </CodeBlockHeader><CodeBlockCode />
  {/if}
</div>
