<script lang="ts">
import { focusables, trapTab } from "../../dom.ts";
import { dialogContext } from "./context.ts";
import type { DialogContentProps } from "./types.ts";

let { size = "md", class: className, children, ...rest }: DialogContentProps = $props();

const dialog = dialogContext.get("DialogContent");
const isOpen = $derived(dialog.state && dialog.controller.isOpen());
const overlay = $derived(dialog.part((c) => c.getOverlayProps()));
const content = $derived(dialog.part((c) => c.getContentProps(), rest));

let element: HTMLDivElement | undefined = $state();

// Focus moves in as the dialog opens, and back to where it was as it closes.
$effect(() => {
  if (!isOpen || !element) return;
  const previous = document.activeElement;
  (focusables(element)[0] ?? element).focus();
  return () => {
    if (previous instanceof HTMLElement || previous instanceof SVGElement) previous.focus();
  };
});

// While modal, Tab stays inside, and the page under it does not scroll.
$effect(() => {
  const content = element;
  if (!isOpen || !content || !dialog.controller.isModal()) return;
  const trap = (event: KeyboardEvent) => trapTab(event, content);
  content.addEventListener("keydown", trap);
  const overflow = document.body.style.overflow;
  document.body.style.overflow = "hidden";
  return () => {
    content.removeEventListener("keydown", trap);
    document.body.style.overflow = overflow;
  };
});
</script>

{#if isOpen}
  <div {...overlay} class="wui-dialog__overlay"></div>
  <div
    bind:this={element}
    tabindex="-1"
    {...content}
    class={["wui-dialog__content", `wui-dialog__content--${size}`, className]}
  >
    {@render children?.()}
  </div>
{/if}
