/*
 * `layer`: while open, the part's element is shown as an overlay — in the top layer and placed
 * against its anchor where the browser can, measured where it cannot (Core's `showOverlay`).
 */
import {
  focusOrigin,
  layerSupport,
  type OverlayOptions,
  showOverlay,
  showUnanchoredOverlay,
} from "@weiui/core";
import { asked } from "./asks.js";
import { type Inst, isGen, type Run, type State, X } from "./element.js";
import { isOpen, type Moves, mover, type Read } from "./moves.js";
import { consumerAttribute, GENERATED, type Props, patch, unpatch } from "./patch.js";

/** A `layer`, compiled. */
export interface Layer {
  readonly o?: Read;
  readonly an?: Read;
  readonly a?: 1;
  readonly si?: OverlayOptions["side"];
  readonly sf?: Read;
  readonly al?: OverlayOptions["align"];
  readonly af?: Read;
  readonly of?: number;
  readonly ff?: Read;
  readonly mw?: 1;
  readonly mo?: Read;
  readonly ls?: Read;
  readonly di?: Read;
  /** The event the page is asked with before `di`, as before an Escape (`asks.ts`). */
  readonly ak?: string;
  /** The backdrop: its `data-part`, its props, its class. */
  readonly bd?: string;
  readonly bp?: Read;
  readonly bc?: string;
  /** Focus moves with it (the part's `focus`). */
  readonly f?: Moves;
}

/**
 * `layer`: while open, the part's element is shown as an overlay — in the top layer and placed
 * against its anchor where the browser can, measured where it cannot (Core's `showOverlay`). A
 * backdrop is the consumer's `data-part` of that name, or one the element makes beside the
 * content; in the top layer the content's own `::backdrop` stands for it.
 */
function shownWith(show: typeof showOverlay, s: State, n: Inst, spec: Layer): Run {
  let was: boolean | undefined;
  let shown: HTMLElement | null = null;
  let hide: (() => void) | undefined;
  let made: HTMLElement | undefined;
  let wrote: Element | undefined;
  const move = mover(s, spec.f);
  const drop = () => {
    made?.remove();
    made = undefined;
  };
  const backdrop = (x: X, content: HTMLElement | null, open: boolean, modal: boolean) => {
    const name = spec.bd;
    if (!name) return undefined;
    const support = content ? layerSupport(content) : undefined;
    const native = support !== undefined && (modal ? support.modal : support.popover);
    // A modal's only: one not modal leaves the page behind it usable.
    const none = !open || native || !modal;
    let node: Element | null | undefined = Array.from(s.h.querySelectorAll("[data-part]")).find(
      (each) => consumerAttribute(each, "data-part") === name && !isGen(each),
    );
    if (!node) {
      if (none || !content) {
        drop();
        return undefined;
      }
      if (!made) {
        made = s.h.ownerDocument.createElement("div");
        made.setAttribute(GENERATED, "");
      }
      if (made.nextSibling !== content) content.parentNode?.insertBefore(made, content);
      node = made;
    }
    const props = (spec.bp?.(x) ?? {}) as Props;
    patch(
      node,
      {
        ...props,
        attributes: { ...props.attributes, ...(none ? { hidden: true } : {}) },
      },
      [spec.bc ?? ""],
      () => s.u(),
    );
    wrote = node;
    return node as HTMLElement;
  };
  return {
    after() {
      move.note();
      const x = new X(s, n);
      const open = isOpen(s, n, spec.o);
      const content = n.o as HTMLElement | null;
      const modal = Boolean(spec.mo?.(x));
      const overlay = backdrop(x, content, open, modal);
      // Open, but not on the page yet: this runs again once it is.
      if (open && !content) return;
      if (open) shown = content;
      const first = was === undefined;
      if (open === was || (first && !open)) {
        was = open;
        return;
      }
      was = open;
      if (open && content) {
        const anchor = spec.an?.(x);
        const options: OverlayOptions = {
          anchored: spec.a === 1,
          ...(anchor instanceof Element ? { anchor } : {}),
          side: (spec.sf?.(x) as OverlayOptions["side"]) ?? spec.si,
          align: (spec.af?.(x) as OverlayOptions["align"]) ?? spec.al,
          offset: (spec.ff?.(x) as number | undefined) ?? spec.of,
          matchWidth: spec.mw === 1,
          modal,
          lockScroll: Boolean(spec.ls?.(x)),
          ...(spec.di
            ? {
                onDismiss: () => {
                  const event = new KeyboardEvent("keydown", { key: "Escape", cancelable: true });
                  if (asked(content, spec.ak, event)) return;
                  (spec.di?.(new X(s, n)) as (() => void) | undefined)?.();
                  s.u();
                },
              }
            : {}),
          ...(overlay ? { backdrop: overlay } : {}),
        };
        for (const key of Object.keys(options) as (keyof OverlayOptions)[])
          if (options[key] === undefined) delete options[key];
        // Shown before focus moves in: `showModal()` would move it first.
        const active = s.h.ownerDocument.activeElement;
        const origin = focusOrigin(content);
        hide = show(content, options);
        if (active instanceof HTMLElement && s.h.ownerDocument.activeElement !== active)
          active.focus();
        move(x, true, content, shown, origin);
        return;
      }
      hide?.();
      hide = undefined;
      move(x, false, content, shown);
    },
    dispose() {
      move.stop();
      hide?.();
      hide = undefined;
      was = undefined;
      drop();
      if (wrote) unpatch(wrote, false);
    },
  };
}

/** `layer`, for a part placed against an anchor (or that may be). */
export function layer(s: State, n: Inst, spec: Layer): Run {
  return shownWith(showOverlay, s, n, spec);
}

/**
 * `layer`, for a part placed against nothing (a dialog, a drawer): shown through Core's
 * `showUnanchoredOverlay`, which brings none of the placement with it.
 */
export function unanchoredLayer(s: State, n: Inst, spec: Layer): Run {
  return shownWith(showUnanchoredOverlay, s, n, spec);
}
