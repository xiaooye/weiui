<!-- Generated from packages/core/src/blueprint/components/menu.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 70dfc3ee4322d35c -->
<script lang="ts">
import { createMenuController, type MenuAction } from "@weiui/core";
import { useConfig } from "../../binding/config.svelte.ts";
import { bindController, ownerModel, share } from "../../binding/core.svelte.ts";
import { MenuContext } from "./context.ts";
import { type MenuProps } from "./types.ts";

let {
  id,
  moreAfter,
  actions,
  step,
  open = $bindable(),
  defaultOpen = false,
  side = "bottom",
  align = "start",
  offset = 4,
  onOpenChange,
  onAction,
  onStepChange,
  children,
}: MenuProps = $props();
const env = useConfig();
const generatedId = $props.id();
let contextTriggerElement: HTMLElement | null = $state(null);
let triggerElement: HTMLElement | null = $state(null);
const openModel = ownerModel(
  () => open,
  (next) => (open = next),
);
const binding = bindController(
  () =>
    createMenuController<MenuAction<string>>({
      id: id ?? generatedId,
      moreAfter: () => moreAfter,
      actions: () => actions,
      onAction: (action: MenuAction) => onAction?.(action),
      step: () => step,
      onStepChange: (step: readonly string[]) => onStepChange?.(step),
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
      locale: () => env().locale,
      strings: () => env().strings?.menu,
    }),
  (controller) => controller.cancelPending(),
);
MenuContext.set(
  share(binding, {
    get contextTriggerElement() {
      return contextTriggerElement;
    },
    set contextTriggerElement(element: HTMLElement | null) {
      contextTriggerElement = element;
    },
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
