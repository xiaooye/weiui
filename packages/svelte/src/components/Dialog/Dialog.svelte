<!-- Generated from packages/core/src/blueprint/components/dialog.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 5ace4be5f09e5a27 -->
<script lang="ts">
import { createDialogController } from "@weiui/core";
import { useConfig } from "../../binding/config.svelte.ts";
import { bindController, ownerModel } from "../../binding/core.svelte.ts";
import { DialogContext } from "./context.ts";
import { type DialogProps } from "./types.ts";

let {
  modal = true,
  id,
  open = $bindable(),
  defaultOpen = false,
  onOpenChange,
  children,
}: DialogProps = $props();
const env = useConfig();
const generatedId = $props.id();
const openModel = ownerModel(
  () => open,
  (next) => (open = next),
);
const binding = bindController(() =>
  createDialogController({
    modal: () => modal,
    outsideInteraction: "reported",
    id: id ?? generatedId,
    open: () => openModel.current,
    defaultOpen: defaultOpen,
    onOpenChange: (next) => {
      const value = next;
      openModel.set(value);
      onOpenChange?.(value);
    },
    closedContent: "unmounted",
    locale: () => env().locale,
    strings: () => env().strings?.dialog,
  }),
);
DialogContext.set(binding);
</script>

{@render children?.({ open: binding.controller.isOpen(), close: binding.controller.close })}
