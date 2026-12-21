/*
 * What a plan element keeps on its node beside its props, each imported only by a family whose
 * plan has it: DOM properties (`properties`), events refused before anything hears them
 * (`refuse`), and its form's reset (`formReset`).
 */
import type { X } from "./element.js";

/** Sets each DOM property that is given and differs (a checkbox's `checked`, `indeterminate`). */
export function dom(node: Element, values: Readonly<Record<string, unknown>>): void {
  const live = node as unknown as Record<string, unknown>;
  for (const [name, value] of Object.entries(values))
    if (value !== undefined && live[name] !== value) live[name] = value;
}

/** A listener kept on `node` between renders under `id`, wired again if the node changed. */
function hook(x: X, node: Element, id: string, wire: () => () => void): void {
  const known = x.n.h.get(id);
  if (known?.n === node) return;
  known?.();
  x.n.h.set(id, Object.assign(wire(), { n: node }));
}

/**
 * Refuses `type` on `node` while `test` holds: heard before anything on the node, neither the
 * consumer's listener nor Core's runs.
 */
export function refuse(
  x: X,
  node: Element,
  key: string,
  type: string,
  test: (event: Event) => unknown,
): void {
  const host = x.s.h;
  hook(x, node, `${key}:${type}`, () => {
    const listener = (event: Event) => {
      if (!node.contains(event.target as Node) || !test(event)) return;
      event.preventDefault();
      event.stopImmediatePropagation();
    };
    host.addEventListener(type, listener, true);
    return () => host.removeEventListener(type, listener, true);
  });
}

/**
 * As `node`'s form resets, before the browser resets its controls: the element's models back where
 * they start, then `run` (Core's state).
 */
export function formReset(x: X, node: Element, key: string, run: (event: Event) => void): void {
  hook(x, node, `${key}:reset`, () => {
    const form = (node as HTMLInputElement).form ?? node.closest("form");
    if (!form) return () => {};
    const listener = (event: Event) => {
      if (event.defaultPrevented) return;
      // The element's models first: what Core reads in `run` is where they start.
      x.s.L.clear();
      x.s.H.clear();
      for (const n of x.s.I.values()) n.l.clear();
      run(event);
      x.s.u();
    };
    form.addEventListener("reset", listener);
    return () => form.removeEventListener("reset", listener);
  });
}
