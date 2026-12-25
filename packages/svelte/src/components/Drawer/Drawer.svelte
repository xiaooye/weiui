<!-- Generated from packages/core/src/blueprint/components/drawer.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 8552b891b39fefe3 -->
<script lang="ts">
import {
  createDrawerController,
  type DrawerSnap,
  dialogStrings as dialogDefaults,
  readDirection,
} from "@weiui/core";
import { stringsOf, useConfig } from "../../binding/config.svelte.ts";
import { bindController, ownerModel } from "../../binding/core.svelte.ts";
import { DrawerContext } from "./context.ts";
import { type DrawerProps } from "./types.ts";

let {
  side = "right",
  snapPoints,
  snap = $bindable(),
  dragFrom = "anywhere",
  id,
  open = $bindable(),
  defaultOpen = false,
  modal = true,
  onSnapChange,
  onOpenChange,
  children,
}: DrawerProps = $props();
const env = useConfig();
const generatedId = $props.id();
const snapModel = ownerModel(
  () => snap,
  (next) => (snap = next),
  true,
);
const openModel = ownerModel(
  () => open,
  (next) => (open = next),
);
const binding = bindController(() =>
  createDrawerController({
    side: () => side,
    snapPoints: () => snapPoints,
    snap: () => snapModel.current,
    onSnapChange: (next) => {
      const value = next;
      snapModel.set(value);
      onSnapChange?.(value);
    },
    dragFrom: () => dragFrom,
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
    strings: () => stringsOf(env, "dialog", dialogDefaults),
    ignoreHandledEscape: true,
    modal: () => modal,
    outsideInteraction: "reported",
    locale: () => env().locale,
  }),
);
DrawerContext.set(binding);
</script>

{@render children?.({ open: binding.controller.isOpen(), close: binding.controller.close })}
