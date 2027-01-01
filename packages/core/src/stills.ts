/*
 * Several pictures in the place of one: a finger swipes through them, as the browser scrolls, and a
 * mouse that goes across shows one after the other. A press on them is that of the card they are on.
 */

/** Has `strip`, a scroller of pictures, follow the pointer over `card`. Gives back the way to stop. */
export function watchStills(strip: unknown, card: unknown): () => void {
  const box = strip as HTMLElement | null | undefined;
  const root = card as HTMLElement | null | undefined;
  const view = box?.ownerDocument?.defaultView;
  if (!box || !root || !view) return () => {};
  const life = new view.AbortController();
  const { signal } = life;
  /** Where it is and how wide, read once as the pointer comes: not for each move. */
  let seen: DOMRect | undefined;
  let rtl = false;
  let shown = 0;
  const show = (index: number) => {
    if (index === shown || !seen) return;
    shown = index;
    // Right to left the first stands at the right, and the rest lie at negative offsets.
    box.scrollLeft = (rtl ? -1 : 1) * index * seen.width;
  };
  box.addEventListener(
    "pointerenter",
    (event) => {
      if (event.pointerType !== "mouse") return;
      seen = box.getBoundingClientRect();
      rtl = view.getComputedStyle(box).direction === "rtl";
    },
    { signal },
  );
  box.addEventListener(
    "pointermove",
    (event) => {
      const count = box.childElementCount;
      if (event.pointerType !== "mouse" || !seen || count < 2) return;
      const share = (event.clientX - seen.left) / Math.max(1, seen.width);
      const along = rtl ? 1 - share : share;
      show(Math.max(0, Math.min(count - 1, Math.floor(along * count))));
    },
    { signal, passive: true },
  );
  box.addEventListener(
    "pointerleave",
    () => {
      show(0);
      seen = undefined;
    },
    { signal },
  );
  box.addEventListener(
    "click",
    (event) => {
      if ((event.target as Element).closest("a[href], button")) return;
      const action =
        root.querySelector<HTMLElement>(
          '.wui-poster-card__action :is(button, a[href]), [slot="action"]:is(button, a[href])',
        ) ?? root.querySelector<HTMLElement>('[data-part="link"]');
      const { ctrlKey, metaKey, shiftKey, altKey } = event;
      event.stopPropagation();
      action?.dispatchEvent(
        new view.MouseEvent("click", {
          bubbles: true,
          cancelable: true,
          view,
          ctrlKey,
          metaKey,
          shiftKey,
          altKey,
        }),
      );
    },
    { signal },
  );
  return () => life.abort();
}
