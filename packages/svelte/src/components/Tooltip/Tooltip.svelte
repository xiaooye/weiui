<!-- Generated from packages/core/src/blueprint/components/tooltip.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 2188f2216ea76947 -->
<script lang="ts">
import { createTooltipController } from "@weiui/core";
import { bindController, ownerModel, share } from "../../binding/core.svelte.ts";
import { useDocumentKeys } from "../../binding/page.svelte.ts";
import { TooltipProviderContext } from "../TooltipProvider/context.ts";
import { TooltipContext } from "./context.ts";
import { type TooltipProps } from "./types.ts";

let {
  id,
  openDelay,
  closeDelay = 150,
  open = $bindable(),
  defaultOpen = false,
  side = "top",
  align = "center",
  offset = 8,
  onOpenChange,
  children,
}: TooltipProps = $props();
const generatedId = $props.id();
const tooltipProviderContext = TooltipProviderContext.optional();
const openModel = ownerModel(
  () => open,
  (next) => (open = next),
);
const binding = bindController(
  () =>
    createTooltipController({
      id: id ?? generatedId,
      openDelay: () => openDelay,
      closeDelay: () => closeDelay,
      open: () => openModel.current,
      defaultOpen: defaultOpen,
      onOpenChange: (next) => {
        const value = next;
        openModel.set(value);
        onOpenChange?.(value);
      },
      group: tooltipProviderContext?.controller,
    }),
  (controller) => controller.cancelPending(),
);
TooltipContext.set(
  share(binding, {
    get side() {
      return side;
    },
    get align() {
      return align;
    },
    get offset() {
      return offset;
    },
  }),
);
useDocumentKeys(
  () => binding.controller.isOpen(),
  (event) => binding.controller.documentKeyDown(event),
);
</script>

{@render children?.({ open: binding.controller.isOpen() })}
