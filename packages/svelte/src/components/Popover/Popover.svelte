<script lang="ts">
import { createPopoverController } from "@weiui/core";
import { bindController } from "../../binding.svelte.ts";
import { popoverContext } from "./context.ts";
import type { PopoverProps } from "./types.ts";

let {
  id,
  defaultOpen,
  open = $bindable(),
  onOpenChange,
  modal = false,
  stickyOnScroll = false,
  children,
}: PopoverProps = $props();

const uid = $props.id();
const popover = bindController(() =>
  createPopoverController({
    id: id ?? `popover-${uid}`,
    defaultOpen,
    open: () => open,
    onOpenChange: (next) => {
      open = next;
      onOpenChange?.(next);
    },
    modal: () => modal,
    stickyOnScroll: () => stickyOnScroll,
    // The content is rendered only while open.
    closedContent: "unmounted",
    // A nested overlay's keys reach this one's content too: an Escape it closed on is handled.
    ignoreHandledEscape: true,
  }),
);
popoverContext.set(popover);
</script>

{@render children?.()}
