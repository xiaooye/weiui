import { createContext, useCallback, useContext, useEffect, useRef } from "react";

interface Layer {
  /** The layer whose content this one is rendered inside, when it is nested in one. */
  parent: Layer | null;
}

/** The open layers, in the order they opened. */
const open: Layer[] = [];

/** The layer a component is rendered inside, so that a layer opened there knows its parent. */
export const LayerContext = createContext<Layer | null>(null);

function isWithin(layer: Layer, ancestor: Layer): boolean {
  for (let up = layer.parent; up !== null; up = up.parent) if (up === ancestor) return true;
  return false;
}

/**
 * A layer is the topmost unless another is open above it: one nested inside it, or one opened
 * after it (and not one it is nested inside).
 */
function isTopmost(layer: Layer): boolean {
  const index = open.indexOf(layer);
  if (index < 0) return true;
  return !open.some(
    (other, at) =>
      other !== layer && (isWithin(other, layer) || (at > index && !isWithin(layer, other))),
  );
}

/**
 * Registers the content of an overlay as a layer while `active`, so that of several open at once
 * only the topmost answers a press outside. Returns the layer — the value for `LayerContext`
 * around the content, so that overlays opened inside it are known to be above it — and whether it
 * is the topmost now.
 */
export function useLayer(active: boolean): { layer: Layer; isTop: () => boolean } {
  const parent = useContext(LayerContext);
  const ref = useRef<Layer | null>(null);
  if (ref.current === null) ref.current = { parent };
  const layer = ref.current;
  layer.parent = parent;
  useEffect(() => {
    if (!active) return;
    open.push(layer);
    return () => {
      const at = open.indexOf(layer);
      if (at >= 0) open.splice(at, 1);
    };
  }, [active, layer]);
  const isTop = useCallback(() => isTopmost(layer), [layer]);
  return { layer, isTop };
}
