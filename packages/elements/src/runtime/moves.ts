/*
 * What the overlay behaviors share (`layer.ts`, `focus.ts`): whether a part is open, the element
 * an expression names, focus moved in as it opens and back as it closes — each move asked first
 * where the part asks (`asks.ts`).
 */
import { focusableElements, focusFirst, focusOrigin, notePresses, returnFocus } from "@weiui/core";
import { asked } from "./asks.js";
import { type Dyn, type Inst, type State, X } from "./element.js";

export type Read = (x: X) => unknown;

/** Whether a part is open: what its layer says (`o`), else the controller's `isOpen()`. */
export const isOpen = (s: State, n: Inst, read: Read | undefined) =>
  Boolean(read ? read(new X(s, n)) : (s.c as Dyn).isOpen?.());

/** An element an expression gives: an element, or the ID of one. */
export function elementOf(s: State, value: unknown): HTMLElement | null {
  if (typeof value === "string") return s.h.ownerDocument.getElementById(value);
  return value instanceof HTMLElement ? value : null;
}

/** How focus moves with a part as it opens and closes. */
export interface Moves {
  /** `false`: it does not move in as it opens. */
  readonly e?: false;
  /** Where it returns; only when it went with the content. */
  readonly b?: Read;
  readonly w?: 1;
  /** The events that ask first, as focus moves in and as it moves back (`asks`). */
  readonly ai?: string;
  readonly ab?: string;
}

/**
 * Focus in as the part opens, back as it closes. Open as the page loads is opening too: Core's
 * `focus.enter` makes no difference between the two, and the other runtimes move it as the part
 * mounts open (a modal dialog open at first holds focus, WAI-ARIA's dialog pattern).
 */
export function mover(s: State, moves: Moves | undefined) {
  let before: HTMLElement | null = null;
  let unnote: (() => void) | undefined;
  const move = (
    x: X,
    open: boolean,
    content: HTMLElement | null,
    shown: Element | null,
    /** Where it opened from, for a caller that showed the content first (`showModal()` moves focus). */
    origin?: HTMLElement | null,
  ) => {
    if (!moves) return;
    if (open) {
      before = origin === undefined ? focusOrigin(content) : origin;
      if (moves.e !== false && content && !asked(content, moves.ai))
        if (!focusFirst(focusableElements(content))) content.focus();
      return;
    }
    const back = elementOf(s, moves.b?.(x)) ?? before;
    before = null;
    if (asked((shown ?? content ?? s.h) as Element, moves.ab)) return;
    // Core decides, also whether a press outside has taken focus elsewhere for good.
    returnFocus(shown as HTMLElement | null, back, moves.w === 1);
  };
  return Object.assign(move, {
    /**
     * Hears presses from the time the part is on the page, open or not: the press that opens it
     * comes before it opens (Core's `notePresses`, for `focusOrigin`).
     */
    note() {
      if (moves && unnote === undefined) unnote = notePresses(s.h.ownerDocument);
    },
    stop() {
      unnote?.();
      unnote = undefined;
    },
  });
}
