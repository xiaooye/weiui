<script lang="ts">
import { focusables, showLayer, trapTab, watchOutsidePress } from "../../dom.ts";
import { popoverContext } from "./context.ts";
import type { PopoverContentProps } from "./types.ts";

let { class: className, children, ...rest }: PopoverContentProps = $props();

const popover = popoverContext.get("PopoverContent");
const isOpen = $derived(popover.state && popover.controller.isOpen());
const content = $derived(popover.part((c) => c.getContentProps(), rest));

let element: HTMLDivElement | undefined = $state();

// As the popover opens it is shown — in the top layer, anchored below its trigger, where the
// browser can; measured where it cannot — and focus moves in; it goes back as it closes.
$effect(() => {
  if (!isOpen || !element) return;
  const previous = document.activeElement;
  const hide = showLayer(element, { anchored: true });
  focusables(element)[0]?.focus();
  return () => {
    hide();
    if (previous instanceof HTMLElement || previous instanceof SVGElement) previous.focus();
  };
});

// Core decides what a press outside or a scroll elsewhere does; only the page can tell where.
$effect(() => {
  const content = element;
  if (!isOpen || !content) return;
  const { controller } = popover;
  const stop = watchOutsidePress(() => [content], controller);
  const scrolled = (event: Event) => {
    if (!(event.target instanceof Node && content.contains(event.target)))
      controller.scrollOutside();
  };
  document.addEventListener("scroll", scrolled, { capture: true, passive: true });
  const trap = (event: KeyboardEvent) => {
    if (controller.isModal()) trapTab(event, content);
  };
  content.addEventListener("keydown", trap);
  return () => {
    stop();
    document.removeEventListener("scroll", scrolled, { capture: true });
    content.removeEventListener("keydown", trap);
  };
});
</script>

{#if isOpen}
  <div bind:this={element} {...content} class={["wui-popover__content", className]}>
    {@render children?.()}
  </div>
{/if}
