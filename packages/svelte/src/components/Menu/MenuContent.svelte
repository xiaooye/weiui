<script lang="ts">
import { partSelector } from "@weiui/core";
import { showLayer, watchOutsidePress } from "../../dom.ts";
import { menuContext } from "./context.ts";
import type { MenuContentProps } from "./types.ts";

let { class: className, children, ...rest }: MenuContentProps = $props();

const menu = menuContext.get("MenuContent");
const isOpen = $derived(menu.state.open);
// Rendered while closed too, `hidden`: its items are known before it first opens.
const content = $derived(menu.part((c) => c.getContentProps(), rest));

let element: HTMLDivElement | undefined = $state();

// In the top layer, anchored below its trigger, where the browser can; measured where it cannot.
$effect(() => {
  if (!isOpen || !element) return;
  return showLayer(element, { anchor: menu.trigger, offset: 4 });
});

// Focus is on the highlighted item, or on the content itself while none is, so its keys work.
$effect(() => {
  void menu.state.highlightedIndex;
  if (!isOpen || !element) return;
  const highlighted = element.querySelector<HTMLElement>(
    `${partSelector("menu", "item")}[data-highlighted]`,
  );
  (highlighted ?? element).focus();
});

// Core hears of a press outside; Tab leaves the menu from its trigger, so that focus moves on
// from there rather than from an item that is hidden by then.
$effect(() => {
  const content = element;
  if (!isOpen || !content) return;
  const stop = watchOutsidePress(() => [content], menu.controller);
  const onTab = (event: KeyboardEvent) => {
    if (event.key === "Tab") menu.trigger?.focus();
  };
  content.addEventListener("keydown", onTab);
  return () => {
    stop();
    content.removeEventListener("keydown", onTab);
    // Closed: focus goes back to the trigger, unless a press outside put it somewhere else.
    const focused = document.activeElement;
    if (focused === null || focused === document.body || content.contains(focused))
      menu.trigger?.focus();
  };
});
</script>

<div bind:this={element} {...content} class={["wui-menu__content", className]}>
  {@render children?.()}
</div>
