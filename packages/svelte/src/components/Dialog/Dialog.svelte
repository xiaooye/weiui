<script lang="ts">
import { createDialogController } from "@weiui/core";
import { bindController } from "../../binding.svelte.ts";
import { dialogContext } from "./context.ts";
import type { DialogProps } from "./types.ts";

let {
  id,
  defaultOpen,
  open = $bindable(),
  onOpenChange,
  modal = true,
  children,
}: DialogProps = $props();

const uid = $props.id();
const dialog = bindController(() =>
  createDialogController({
    id: id ?? `dialog-${uid}`,
    defaultOpen,
    open: () => open,
    onOpenChange: (next) => {
      open = next;
      onOpenChange?.(next);
    },
    modal: () => modal,
    // The content is rendered only while open.
    closedContent: "unmounted",
    // A nested dialog's keys reach this one's content too: an Escape the inner one closed on is
    // already handled.
    ignoreHandledEscape: true,
  }),
);
dialogContext.set(dialog);
</script>

{@render children?.()}
