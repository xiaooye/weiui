import { enterOverlay, type OverlayEntry, type WeiUIEvent, watchOutsidePress } from "@weiui/core";
import { createContext, type RefObject, useContext, useEffect, useRef } from "react";
import { useLatest } from "./use-core-controller";

/** What a press outside is reported to: a Core controller that decides whether it closes. */
export interface OutsidePressTarget {
  interactOutside(event?: WeiUIEvent, onInteractOutside?: (event: WeiUIEvent) => void): void;
}

type Region = RefObject<HTMLElement | null>;

/** The open overlay a component is rendered inside, as React's tree knows it. */
export interface OverlayHolder {
  /** Its place on Core's stack of open overlays, while it is open. */
  current: OverlayEntry | null;
  /** Its content. */
  readonly content: RefObject<HTMLElement | null> | undefined;
}

/**
 * The overlay the component being rendered is inside: an overlay provides its holder (the value
 * `useOutsidePress` returns) around its content, so that an overlay opened in there is known to
 * be inside it even when it is rendered through a portal, out of it on the page.
 */
export const OverlayContext = createContext<OverlayHolder | null>(null);

/**
 * While `active`, puts the content on Core's stack of open overlays (`enterOverlay`) and watches
 * the page for a press outside it (`watchOutsidePress`), reporting each one to Core, which
 * decides whether it closes. Of several overlays open at once — a date picker in a dialog in a
 * drawer — only the topmost hears a press, and a press in an overlay opened inside this one is not
 * outside it, wherever that one is rendered. The owner's `onInteractOutside` is handed a
 * cancelable event of its own, as this prop always has been: preventing it keeps the content open.
 *
 * `inside` is the content, or a list whose first entry is the content and whose others are the
 * component's own parts beside it — a trigger, a field — that a press on is not outside either;
 * the second, when there is one, is what the overlay is opened from. Nothing is reported while the
 * content is not mounted. Returns the holder of its place on the stack, for `OverlayContext`.
 */
export function useOutsidePress(
  inside: Region | readonly Region[],
  controller: OutsidePressTarget,
  active: boolean,
  onInteractOutside?: (event: MouseEvent) => void,
  activation: "press" | "release" = "press",
): OverlayHolder {
  const parent = useContext(OverlayContext);
  const holder = useRef<OverlayHolder | null>(null);
  holder.current ??= {
    current: null,
    content: Array.isArray(inside) ? inside[0] : (inside as Region),
  };
  const own = holder.current;
  const ask = useLatest(onInteractOutside);
  const regions = useLatest(Array.isArray(inside) ? inside : [inside as Region]);
  useEffect(() => {
    if (!active) return;
    const [content, owner] = regions.current;
    const overlay = enterOverlay(document, {
      content: () => content?.current ?? null,
      owner: owner?.current ?? null,
      // Asked as a press comes: an overlay opened along with this one is put on the stack after it.
      parent: parent === null ? undefined : () => parent.current,
    });
    own.current = overlay;
    const stop = watchOutsidePress(document, {
      activation,
      inside: () => regions.current.map((region) => region.current),
      overlay,
      onPress: (event) => {
        const outside = new Event("interactoutside", { cancelable: true });
        Object.defineProperty(outside, "target", { value: event.target });
        // The prop's type says MouseEvent; what it has always been given is this stand-in.
        controller.interactOutside(outside, () => ask.current?.(outside as unknown as MouseEvent));
      },
    });
    return () => {
      stop();
      overlay.leave();
      if (own.current === overlay) own.current = null;
    };
  }, [controller, active, ask, regions, parent, own, activation]);
  return own;
}
