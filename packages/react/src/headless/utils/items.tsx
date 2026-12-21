"use client";
/*
 * What a part reads of the content it is given, before that content renders: the parts declared
 * in it (a select's items, for Core's list), their text, and their place among their siblings (a
 * menu's items, which Core's keys walk by index).
 */
import type { CollectionItem } from "@weiui/core";
import {
  Children,
  cloneElement,
  createContext,
  createElement,
  Fragment,
  isValidElement,
  type ReactElement,
  type ReactNode,
  useContext,
  useLayoutEffect,
  useRef,
} from "react";

type Props = { children?: ReactNode; value?: unknown; disabled?: unknown; [name: string]: unknown };

/** The text content renders as, read from its strings and numbers. */
export function textOf(content: ReactNode): string {
  let text = "";
  Children.forEach(content, (child) => {
    if (typeof child === "string" || typeof child === "number") text += child;
    else if (isValidElement<Props>(child)) text += textOf(child.props.children);
  });
  return text;
}

/** The elements of `parts` in `content`, in order, looking into every element's children. */
function findParts(content: ReactNode, parts: readonly unknown[], out: ReactElement<Props>[] = []) {
  Children.forEach(content, (child) => {
    if (!isValidElement<Props>(child)) return;
    if (parts.includes(child.type)) out.push(child);
    else findParts(child.props.children, parts, out);
  });
  return out;
}

/** Whether `content` holds one of `parts`, at any depth. */
export const holds = (content: ReactNode, ...parts: unknown[]) =>
  findParts(content, parts).length > 0;

/**
 * The items of a listbox, as its content declares them: each `item` part's `value`, `disabled`,
 * and label — the text its content reads, else its value.
 */
export function declaredItems(content: ReactNode, item: unknown): CollectionItem[] {
  return findParts(content, [item]).map((element) => {
    const value = String(element.props.value ?? "");
    const label = textOf(element.props.children).trim() || value;
    return element.props.disabled === true ? { value, label, disabled: true } : { value, label };
  });
}

/** `content`'s children, with arrays and fragments opened. */
function flatten(content: ReactNode): ReactNode[] {
  return Children.toArray(content).flatMap((child) =>
    isValidElement<Props>(child) && child.type === Fragment
      ? flatten(child.props.children)
      : [child],
  );
}

/**
 * Items numbered by their place among their part's content (a menu's items): `number` gives each
 * item the content holds its index and lists the items for Core (`value` is the index); `useIndex`,
 * in an item, reads it. The content of a part of `through` (a menu's group) is numbered too, in
 * page order with the rest. With `fields` (a part's `collect.by: "props"`), each item's props of
 * those names, its default where it gives none, are gathered into one object per item, in order.
 */
export function createItemIndex(collector: string) {
  const IndexContext = createContext<number | null>(null);
  return {
    number<Fields = Record<string, unknown>>(
      content: ReactNode,
      parts: readonly unknown[],
      through: readonly unknown[] = [],
      fields: Readonly<Record<string, unknown>> = {},
    ) {
      const items: CollectionItem[] = [];
      const declared: Fields[] = [];
      const numbered = (nodes: ReactNode): ReactNode[] =>
        flatten(nodes).map((child) => {
          if (!isValidElement<Props>(child)) return child;
          if (through.includes(child.type))
            return cloneElement(child, undefined, numbered(child.props.children));
          if (!parts.includes(child.type)) return child;
          const index = items.length;
          items.push({ value: String(index), label: "", disabled: child.props.disabled === true });
          declared.push(
            Object.fromEntries(
              Object.entries(fields).map(([name, initial]) => [name, child.props[name] ?? initial]),
            ) as Fields,
          );
          return createElement(
            IndexContext.Provider,
            { key: child.key ?? index, value: index },
            child,
          );
        });
      const nodes = numbered(content);
      return { nodes, items, fields: declared };
    },
    useIndex(part: string): number {
      const index = useContext(IndexContext);
      if (index === null) throw new Error(`<${part}> must be rendered inside <${collector}>`);
      return index;
    },
  };
}

/**
 * Hands Core the items a part has just read from its content (`into`: the controller's
 * `syncItems` or `setItems`), before paint, each time they change.
 */
export function useCollected(
  into: (items: readonly CollectionItem[]) => void,
  items: readonly CollectionItem[],
): void {
  const latest = useRef(into);
  latest.current = into;
  const signature = JSON.stringify(items);
  useLayoutEffect(() => latest.current(JSON.parse(signature) as CollectionItem[]), [signature]);
}
