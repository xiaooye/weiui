<script lang="ts">
import { focusables, modalInTopLayer, showLayer, trapTab } from "../../dom.ts";
import { dialogContext } from "./context.ts";
import type { DialogContentProps } from "./types.ts";

let { size = "md", class: className, children, ...rest }: DialogContentProps = $props();

const dialog = dialogContext.get("DialogContent");
const isOpen = $derived(dialog.state && dialog.controller.isOpen());
const overlay = $derived(dialog.part((c) => c.getOverlayProps()));
const content = $derived(dialog.part((c) => c.getContentProps(), rest));

let element: HTMLDialogElement | undefined = $state();
// The top layer, known once on the page: the server, and hydration, render the fallback.
let native = $state(false);
$effect(() => {
  native = dialog.controller.isModal() && modalInTopLayer();
});

// As the dialog opens: where focus was is noted, the `<dialog>` is shown (with `showModal()` in
// the top layer where the browser can; the page behind does not scroll), and focus moves in. As
// it closes, focus goes back.
$effect(() => {
  if (!isOpen || !element) return;
  const previous = document.activeElement;
  const modal = dialog.controller.isModal();
  const hide = showLayer(element, {
    modal,
    lockScroll: modal,
    onDismiss: () => dialog.controller.close(),
  });
  (focusables(element)[0] ?? element).focus();
  return () => {
    hide();
    if (previous instanceof HTMLElement || previous instanceof SVGElement) previous.focus();
  };
});

// While modal, Tab stays inside.
$effect(() => {
  const content = element;
  if (!isOpen || !content || !dialog.controller.isModal()) return;
  const trap = (event: KeyboardEvent) => trapTab(event, content);
  content.addEventListener("keydown", trap);
  return () => content.removeEventListener("keydown", trap);
});
</script>

{#if isOpen}
  <!-- In the top layer the dialog's own ::backdrop stands for the overlay. -->
  {#if !native}<div {...overlay} class="wui-dialog__overlay"></div>{/if}
  <dialog
    bind:this={element}
    tabindex="-1"
    {...content}
    class={["wui-dialog__content", `wui-dialog__content--${size}`, className]}
  >
    {@render children?.()}
  </dialog>
{/if}
