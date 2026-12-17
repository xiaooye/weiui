/*
 * The options of a listbox whose options are Svelte children. Core's keys walk them in the order
 * of the page, and each option's text is known only once it is rendered: so the list is handed to
 * Core from the page, after every change. Before the page exists (on the server, or before the
 * first mount) the options are handed over in the order they were created, named by `label` or
 * by their value.
 */
import { type CollectionItem, partSelector } from "@weiui/core";
import { SvelteMap } from "svelte/reactivity";

/** One option, as its component knows it: getters, so the list follows the option's props. */
export interface ListboxOption {
  readonly value: string;
  readonly label: string | undefined;
  readonly disabled: boolean | undefined;
}

interface Collection {
  setItems(items: readonly CollectionItem[]): void;
  syncItems(items: readonly CollectionItem[]): void;
}

function itemOf(option: ListboxOption, element?: Element): CollectionItem {
  const label = option.label ?? (element?.textContent?.trim() || option.value);
  return option.disabled
    ? { value: option.value, label, disabled: true }
    : { value: option.value, label };
}

export class ListboxOptions {
  /** The listbox element, set by the content part while it is mounted. */
  content: HTMLElement | undefined = $state();
  #declared: ListboxOption[] = [];
  #mounted = new SvelteMap<Element, ListboxOption>();
  #collection: Collection;
  /** Whether the page has shown an option yet: until then, an empty page says nothing. */
  #shown = false;

  /** Call during the root's initialization: the hand-over is an effect of the root. */
  constructor(component: string, collection: Collection) {
    this.#collection = collection;
    $effect(() => {
      const content = this.content;
      if (!content || (this.#mounted.size === 0 && !this.#shown)) return;
      this.#shown = true;
      const items = Array.from(content.querySelectorAll(partSelector(component, "item"))).flatMap(
        (element) => {
          const option = this.#mounted.get(element);
          return option === undefined ? [] : [itemOf(option, element)];
        },
      );
      this.#declared = [];
      collection.syncItems(items);
    });
  }

  /** An option being created: until the page is there, the list is the options created so far. */
  declare(option: ListboxOption): void {
    if (this.#shown) return;
    this.#declared.push(option);
    this.#collection.setItems(this.#declared.map((each) => itemOf(each)));
  }

  /** An option's element, recorded for as long as it is mounted: an attachment. */
  attach(option: ListboxOption) {
    return (element: Element) => {
      this.#mounted.set(element, option);
      return () => {
        this.#mounted.delete(element);
      };
    };
  }
}
