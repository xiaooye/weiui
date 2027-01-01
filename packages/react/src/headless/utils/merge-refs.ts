import type { Ref, RefCallback } from "react";

/**
 * One ref callback that hands the element to every ref given: the consumer's own and the ones
 * this layer needs (positioning, focus). Make it once per set of refs (`useMemo`): a new callback
 * on every render would detach and attach the element each time.
 */
export function mergeRefs<T>(...refs: readonly (Ref<T> | undefined)[]): RefCallback<T> {
  return (node) => {
    for (const ref of refs) {
      if (typeof ref === "function") ref(node);
      else if (ref) ref.current = node;
    }
  };
}

/**
 * A ref callback that hands `ref` the element with `methods` on it: what the owner of a component
 * may call on its reference (a blueprint's `exposes`). Made once per ref, as `mergeRefs`.
 */
export function refWith<T extends object, Methods extends object>(
  ref: Ref<T & Methods> | undefined,
  methods: Methods,
): RefCallback<T> {
  const give = mergeRefs(ref);
  return (node) => {
    give(node && Object.assign(node, methods));
  };
}
