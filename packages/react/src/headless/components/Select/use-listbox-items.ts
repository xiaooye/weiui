import { type CollectionItem, partSelector } from "@weiui/core";
import { type RefObject, useLayoutEffect, useRef } from "react";

/**
 * The options of a listbox whose options are React children, each recorded against its element.
 * Core's keys walk the options in the order of the page, and a child can say what it stands for
 * only once it is rendered.
 */
export type ListboxOptions = Map<Element, CollectionItem>;

/** The record of one listbox's options, kept for the life of the component. */
export function useListboxOptions(): ListboxOptions {
  const ref = useRef<ListboxOptions | null>(null);
  if (ref.current === null) ref.current = new Map();
  return ref.current;
}

/**
 * Records one option, against its element, for as long as that element is mounted. Returns the
 * ref to give the element.
 */
export function useListboxOption(
  options: ListboxOptions,
  item: CollectionItem,
): RefObject<HTMLDivElement | null> {
  const ref = useRef<HTMLDivElement>(null);
  const { value, label, disabled } = item;
  useLayoutEffect(() => {
    const element = ref.current;
    if (element === null) return;
    options.set(element, disabled === undefined ? { value, label } : { value, label, disabled });
    return () => {
      options.delete(element);
    };
  }, [options, value, label, disabled]);
  return ref;
}

/**
 * After each rendering of the listbox, hands Core its options as the page shows them: in the
 * order of the page, whatever order they mounted in. (The options' own effects have run by then:
 * React runs a child's layout effects before its parent's.) A closed listbox is not rendered and
 * hands nothing over, so Core keeps the options it saw last: their labels still name the value.
 */
export function useCollectOptions(
  listbox: RefObject<HTMLElement | null>,
  options: ListboxOptions,
  component: string,
  sync: (items: readonly CollectionItem[]) => void,
): void {
  useLayoutEffect(() => {
    const element = listbox.current;
    if (element === null) return;
    const items = Array.from(element.querySelectorAll(partSelector(component, "item"))).flatMap(
      (option) => {
        const item = options.get(option);
        return item === undefined ? [] : [item];
      },
    );
    sync(items);
  });
}
