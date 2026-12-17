<script lang="ts">
import { createMenuController, partSelector } from "@weiui/core";
import { SvelteMap } from "svelte/reactivity";
import { bindController } from "../../binding.svelte.ts";
import { menuContext } from "./context.ts";
import type { MenuProps } from "./types.ts";

let { id, onOpenChange, children }: MenuProps = $props();

const uid = $props.id();
const menu = bindController(() =>
  createMenuController({
    id: id ?? `menu-${uid}`,
    onOpenChange: (next) => onOpenChange?.(next),
    // Focus follows the highlighted item, so the first one takes it as the menu opens.
    highlightOnOpen: "first",
    // A press outside the content, the trigger's included, closes the menu; a click on the
    // trigger only ever opens it.
    triggerAction: "open",
  }),
);

let trigger: HTMLElement | undefined = $state();
let items: readonly Element[] = $state.raw([]);
let created = 0;
const known = new SvelteMap<Element, () => boolean>();

// The items as the page orders them, for Core's keys: the content's own, not a nested menu's.
$effect(() => {
  const elements = [...known.keys()];
  const content = elements[0]?.closest(partSelector("menu", "content"));
  const ordered = content
    ? Array.from(content.querySelectorAll(partSelector("menu", "item"))).filter((element) =>
        known.has(element),
      )
    : [];
  items = ordered;
  // No label: typeahead reads each item's label from the page, where it is rendered.
  menu.controller.setItems(
    ordered.map((element, index) => ({
      value: String(index),
      label: "",
      disabled: known.get(element)?.() ?? false,
    })),
  );
});

menuContext.set({
  ...menu,
  get state() {
    return menu.state;
  },
  get trigger() {
    return trigger;
  },
  setTrigger: (element) => {
    trigger = element;
  },
  get items() {
    return items;
  },
  claimIndex: () => created++,
  addItem(element, disabled) {
    known.set(element, disabled);
    return () => known.delete(element);
  },
});
</script>

{@render children?.()}
