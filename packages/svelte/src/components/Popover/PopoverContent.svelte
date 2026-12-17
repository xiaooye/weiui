<script lang="ts">
import { focusables, trapTab, watchOutsidePress } from "../../dom.ts";
import { popoverContext } from "./context.ts";
import type { PopoverContentProps } from "./types.ts";

let { class: className, children, ...rest }: PopoverContentProps = $props();

const popover = popoverContext.get("PopoverContent");
const isOpen = $derived(popover.state && popover.controller.isOpen());
const content = $derived(popover.part((c) => c.getContentProps(), rest));

let element: HTMLDivElement | undefined = $state();

// Focus moves in as the popover opens, and back to where it was as it closes.
$effect(() => {
  if (!isOpen || !element) return;
  const previous = document.activeElement;
  focusables(element)[0]?.focus();
  return () => {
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
