import { readEnvironment, subscribeEnvironment } from "./environment";
import { type MotionMode, type MotionPreference, resolveMotionMode } from "./motion";
import { motionAncestors, relayMotionScope } from "./motion-scope";

/** Read the physical and, for a portal, logical ancestor scopes and the node's own environment. */
export function readMotionMode(
  node?: Element | null,
  local?: MotionPreference,
  source?: Element | null,
): MotionMode {
  const view = (node ?? source)?.ownerDocument?.defaultView ?? undefined;
  const scopes = [...motionAncestors(node), ...motionAncestors(source)];
  return resolveMotionMode(
    local,
    readEnvironment("reducedMotion", view) ? "reduced" : "full",
    ...scopes.map((scope) => {
      const value = scope.getAttribute("data-wui-motion");
      return value === "off" || value === "none" || value === "reduced" ? value : undefined;
    }),
  );
}

/**
 * Whether what the page moves by itself may glide there, where `element` is. What goes with a
 * finger is the finger's own movement, and does so under reduced motion as well.
 */
export function allowsMotion(element?: unknown): boolean {
  const node =
    typeof (element as Partial<Element> | undefined)?.getAttribute === "function"
      ? (element as Element)
      : undefined;
  return !node || readMotionMode(node) === "full";
}

/** Subscribe to mounted ancestors and media preference. Call again when a portal is moved. */
export function watchMotionMode(
  node: Element,
  listener: (mode: MotionMode) => void,
  local?: MotionPreference,
  source?: Element | null,
): () => void {
  const view = node.ownerDocument.defaultView;
  let current = readMotionMode(node, local, source);
  const update = () => {
    const next = readMotionMode(node, local, source);
    if (current !== next) {
      current = next;
      listener(next);
    }
  };
  const stop = subscribeEnvironment("reducedMotion", update, view ?? undefined);
  const observer = view?.MutationObserver ? new view.MutationObserver(update) : undefined;
  for (const ancestor of new Set([...motionAncestors(node), ...motionAncestors(source)]))
    observer?.observe(ancestor, {
      attributes: true,
      attributeFilter: ["data-wui-motion"],
    });
  return () => {
    stop();
    observer?.disconnect();
  };
}

/** Relay the logical ancestor scope while preserving an existing stricter preference. */
export function inheritMotionMode(node: Element, source: Element): () => void {
  const relay = relayMotionScope(source, node);
  return () => {
    relay.stop();
    relay.restore();
  };
}
