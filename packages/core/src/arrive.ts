import { allowsMotion } from "./motion-preference";

/** How long something arrived at stays marked, in milliseconds: long enough for an eye to find it. */
const MARKED = 2000;

/**
 * Brings `target` into view for a reader who came for it (from a link, a search), and marks it for a
 * moment with `data-arrived`. Returns what takes the mark back.
 */
export function arriveAt(target: unknown, where: "start" | "center" = "center"): () => void {
  const element = target as Partial<HTMLElement> | null | undefined;
  if (typeof element?.scrollIntoView !== "function") return () => {};
  element.scrollIntoView({
    block: where,
    inline: "nearest",
    behavior: allowsMotion(element) ? "smooth" : "instant",
  });
  element.setAttribute?.("data-arrived", "");
  const clear = () => element.removeAttribute?.("data-arrived");
  const timer = setTimeout(clear, MARKED);
  return () => {
    clearTimeout(timer);
    clear();
  };
}

/**
 * For a runtime to call with a Collapse as it opens or closes, before that is painted: one whose
 * content is taller than `most` pixels is open, or closed, at once. More of the page would move than
 * an eye can follow. Its height is read once, here.
 */
export function settleCollapse(target: unknown, most = 240): void {
  const element = target as Partial<HTMLElement> | null | undefined;
  const content = element?.firstElementChild;
  if (!content) return;
  element?.toggleAttribute?.("data-still", content.scrollHeight > most);
}
