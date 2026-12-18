<!-- Generated from packages/core/src/blueprint/components/drawer.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 16208be53a1bc17b -->
<script lang="ts">
import { createDrawerController, readDirection } from "@weiui/core";
import { bindController, ownerModel } from "../../binding/core.svelte.ts";
import { useWeiUI } from "../../binding/provider.svelte.ts";
import { DrawerContext } from "./context.ts";
import { type DrawerProps } from "./types.ts";

let {
  side = "right",
  id,
  open = $bindable(),
  defaultOpen = false,
  onOpenChange,
  children,
}: DrawerProps = $props();
const env = useWeiUI();
const generatedId = $props.id();
const openModel = ownerModel(
  () => open,
  (next) => (open = next),
);
const binding = bindController(() =>
  createDrawerController({
    side: () => side,
    swipeable: () => !env.reducedMotion(),
    direction: readDirection,
    id: id ?? generatedId,
    open: () => openModel.current,
    defaultOpen: defaultOpen,
    onOpenChange: (next) => {
      const value = next;
      openModel.set(value);
      onOpenChange?.(value);
    },
    closedContent: "unmounted",
    strings: () => env.strings("dialog"),
    ignoreHandledEscape: true,
    outsideInteraction: "reported",
    locale: () => env.locale(),
  }),
);
DrawerContext.set(binding);
</script>

{@render children?.({ open: binding.controller.isOpen(), close: binding.controller.close })}
