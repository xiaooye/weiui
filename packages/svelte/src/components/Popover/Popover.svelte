<!-- Generated from packages/core/src/blueprint/components/popover.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 5293706a09da480f -->
<script lang="ts">
import { createPopoverController } from "@weiui/core";
import { bindController, ownerModel, share } from "../../binding/core.svelte.ts";
import { useWeiUI } from "../../binding/provider.svelte.ts";
import { PopoverContext } from "./context.ts";
import { type PopoverProps } from "./types.ts";

let {
  modal = false,
  stickyOnScroll = false,
  id,
  open = $bindable(),
  defaultOpen = false,
  side = "bottom",
  align = "start",
  offset = 8,
  collisionPadding = 8,
  onOpenChange,
  children,
}: PopoverProps = $props();
const env = useWeiUI();
const generatedId = $props.id();
const openModel = ownerModel(
  () => open,
  (next) => (open = next),
);
const binding = bindController(() =>
  createPopoverController({
    modal: () => modal,
    stickyOnScroll: () => stickyOnScroll,
    id: id ?? generatedId,
    open: () => openModel.current,
    defaultOpen: defaultOpen,
    onOpenChange: (next) => {
      const value = next;
      openModel.set(value);
      onOpenChange?.(value);
    },
    closedContent: "unmounted",
    locale: () => env.locale(),
    strings: () => env.strings("popover"),
  }),
);
PopoverContext.set(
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
    get collisionPadding() {
      return collisionPadding;
    },
  }),
);
</script>

{@render children?.({ open: binding.controller.isOpen(), close: binding.controller.close })}
