/*
 * `focus`: Tab kept inside, focus following the highlight, Tab leaving from elsewhere, focus put
 * in after a render, and (without a layer) focus in as the part opens and back as it closes.
 */
import { focusFirst, originOf, trapFocus } from "@weiui/core";
import { type Dyn, type Inst, type Run, type State, X } from "./element.js";
import { elementOf, isOpen, type Moves, mover, type Read } from "./moves.js";

/** A `focus`, compiled. */
export interface Focus {
  readonly o?: Read;
  readonly t?: Read;
  readonly tf?: Read;
  /** Focus follows the highlighted item: its selector. */
  readonly h?: string;
  readonly ap?: { readonly w: Read; readonly c?: string; readonly t?: Read };
  /** Without a layer (which moves it), how focus moves as it opens and closes. */
  readonly m?: Moves;
}

/**
 * `focus`: Tab kept inside while `trap` holds; focus following the highlighted item; Tab leaving
 * as if from `tabFrom` (none: from what had focus as it opened); focus put into the part after a
 * render in which `apply.when` holds; and, without a layer, focus in as the part opens and back as
 * it closes.
 */
export function focus(s: State, n: Inst, spec: Focus): Run {
  let bound: HTMLElement | null = null;
  let followed: Element | null = null;
  let was: boolean | undefined;
  const move = mover(s, spec.m);
  const keys = (event: Event) => {
    if ((event as KeyboardEvent).key !== "Tab") return;
    const x = new X(s, n, undefined, event);
    if (spec.t?.(x)) trapFocus(event as KeyboardEvent, n.o as HTMLElement | null);
    if (spec.tf) (elementOf(s, spec.tf(x)) ?? originOf(n.o as Element | null))?.focus();
  };
  return {
    after() {
      move.note();
      const x = new X(s, n);
      const own = n.o as HTMLElement | null;
      if (own !== bound && (spec.t || spec.tf)) {
        bound?.removeEventListener("keydown", keys);
        own?.addEventListener("keydown", keys);
        bound = own;
      }
      const open = isOpen(s, n, spec.o);
      if (spec.h) {
        const target = open && own ? (own.querySelector(spec.h) ?? own) : null;
        // During an owner-held close the highlight clears before open changes.
        // Don't pull focus back from the external target into a disappearing list.
        const clearingOutside =
          target === own &&
          followed !== null &&
          own !== null &&
          !own.contains(own.ownerDocument.activeElement);
        if (!clearingOutside && target !== followed && target instanceof HTMLElement)
          focusFirst([target], false);
        followed = target;
      }
      if (spec.ap && own && spec.ap.w(x)) {
        if (spec.ap.c) (x.c[spec.ap.c] as Dyn | undefined)?.(own);
        else (elementOf(s, spec.ap.t?.(x)) ?? own).focus();
      }
      if (open !== was) {
        const first = was === undefined;
        was = open;
        if (!first || open) move(x, open, own, own);
      }
    },
    dispose() {
      move.stop();
      bound?.removeEventListener("keydown", keys);
      bound = null;
      followed = null;
      was = undefined;
    },
  };
}
