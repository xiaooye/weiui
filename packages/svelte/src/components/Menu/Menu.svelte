<!-- Generated from packages/core/src/blueprint/components/menu.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 31e726b1b408bf9a -->
<script lang="ts">
import { createMenuController } from "@weiui/core";
import { bindController, ownerModel, share } from "../../binding/core.svelte.ts";
import { MenuContext } from "./context.ts";
import { type MenuProps } from "./types.ts";

let {
  id,
  open = $bindable(),
  defaultOpen = false,
  side = "bottom",
  align = "start",
  offset = 4,
  onOpenChange,
  children,
}: MenuProps = $props();
const generatedId = $props.id();
let triggerElement: HTMLElement | null = $state(null);
const openModel = ownerModel(
  () => open,
  (next) => (open = next),
);
const binding = bindController(() =>
  createMenuController({
    id: id ?? generatedId,
    open: () => openModel.current,
    defaultOpen: defaultOpen,
    onOpenChange: (next) => {
      const value = next;
      openModel.set(value);
      onOpenChange?.(value);
    },
    highlightOnOpen: "first",
    triggerAction: "open",
    closedContent: "unmounted",
  }),
);
MenuContext.set(
  share(binding, {
    get triggerElement() {
      return triggerElement;
    },
    set triggerElement(element: HTMLElement | null) {
      triggerElement = element;
    },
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
</script>

{@render children?.({ open: binding.controller.isOpen() })}
