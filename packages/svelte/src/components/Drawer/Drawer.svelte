<!-- Generated from packages/core/src/blueprint/components/drawer.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 219733af317a2e0d -->
<script lang="ts">
import {
  createDrawerController,
  dialogStrings as dialogDefaults,
  readDirection,
} from "@weiui/core";
import { stringsOf, useConfig, useReducedMotion } from "../../binding/config.svelte.ts";
import { bindController, ownerModel } from "../../binding/core.svelte.ts";
import { DrawerContext } from "./context.ts";
import { type DrawerProps } from "./types.ts";

let {
  side = "right",
  id,
  open = $bindable(),
  defaultOpen = false,
  modal = true,
  onOpenChange,
  children,
}: DrawerProps = $props();
const env = useConfig();
const envReducedMotion = useReducedMotion();
const generatedId = $props.id();
const openModel = ownerModel(
  () => open,
  (next) => (open = next),
);
const binding = bindController(() =>
  createDrawerController({
    side: () => side,
    swipeable: () => !envReducedMotion(),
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
