<!-- Generated from packages/core/src/blueprint/components/ai/tool-call.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated af583ca3ae0aada2 -->
<script lang="ts">
import { createToolCallController } from "@weiui/core/ai";
import { bindController, ownerModel, partProps } from "../../binding/core.svelte.ts";
import { useSync } from "../../binding/page.svelte.ts";
import { useWeiUI } from "../../binding/provider.svelte.ts";
import { ToolCallContext } from "./context.ts";
import ToolCallApproval from "./ToolCallApproval.svelte";
import ToolCallContent from "./ToolCallContent.svelte";
import ToolCallTrigger from "./ToolCallTrigger.svelte";
import { type ToolCallProps } from "./types.ts";

let {
  id,
  name,
  title,
  status,
  input,
  inputSummary,
  output,
  error,
  open = $bindable(),
  defaultOpen = false,
  maxChars = 20000,
  formatValue,
  onOpenChange,
  children,
  approval,
  class: className,
  ...rest
}: ToolCallProps = $props();
const env = useWeiUI();
const generatedId = $props.id();
const openModel = ownerModel(
  () => open,
  (next) => (open = next),
);
const binding = bindController(() =>
  createToolCallController({
    id: id ?? generatedId,
    name: () => name,
    title: () => title,
    status: () => status,
    input: () => input,
    inputSummary: () => inputSummary,
    output: () => output,
    error: () => error,
    open: () => openModel.current,
    defaultOpen: defaultOpen,
    onOpenChange: (next) => {
      const value = next;
      openModel.set(value);
      onOpenChange?.(value);
    },
    maxChars: () => maxChars,
    formatValue: formatValue,
    closedContent: "unmounted",
    strings: () => env.strings("ai"),
    locale: () => env.locale(),
    announcer: env.announcer(),
    reducedMotion: () => env.reducedMotion(),
  }),
);
ToolCallContext.set(binding);
useSync(
  () => status,
  (value) => binding.controller.syncStatus(value),
);
</script>

<div {...partProps(binding.controller.getRootProps(), rest)} class={[className]}>
  {#if children}
    {@render children()}
  {:else}
    <ToolCallTrigger /><ToolCallContent />{#if approval !== undefined}
      <ToolCallApproval>
        {@render approval?.()}
      </ToolCallApproval>
    {/if}
  {/if}
</div>
