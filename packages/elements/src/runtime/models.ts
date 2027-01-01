/*
 * The controller and the models, for a family whose plan has them (its table's `cb`): the
 * controller created once the consumer's nodes are known, heard as it changes; the models held by
 * the element and handed to Core as the owner's values, so that Core never changes one itself and
 * a change the page refuses leaves nothing to undo.
 */
import { type Binding, type Dyn, type Inst, kebab, type State, X } from "./element.js";

/** What the element keeps of its models beside their values (`State.L`, `State.H`). */
interface Kept {
  /** Stops hearing the controller. */
  o?: (() => void) | undefined;
  /** The controller was created in this task: a property the page sets now is one it starts with. */
  fresh: boolean;
  /** The models' values as last rendered: what a refused change keeps where Core held one. */
  readonly shown: Map<string, unknown>;
  /**
   * The models the element holds as Core started them, no change since: Core starts them again
   * as parts come or go (a splitter's sizes, its panels arriving after it).
   */
  readonly first: Set<string>;
  /** The models Core starts again as something becomes true, where it is true. */
  readonly renewed: Set<string>;
}

const kept = new WeakMap<State, Kept>();
const of = (s: State): Kept => {
  let k = kept.get(s);
  if (!k) {
    k = { fresh: false, shown: new Map(), first: new Set(), renewed: new Set() };
    kept.set(s, k);
  }
  return k;
};

/** The owner's value of a model, handed to Core: the page's, else the element's. */
export const ov = (s: State, name: string): unknown => s.L.get(name) ?? s.H.get(name);

/**
 * A complex prop it cannot do without, not set yet (a prompt's `onSubmit`): nothing is made —
 * not even its controller, for a part around it to read — until the page sets it.
 */
export const waits = (s: State): boolean =>
  s.c === undefined &&
  Object.entries(s.f.root.p ?? {}).some(
    ([name, [kinds]]) => kinds & 64 && s.G.get(name) === undefined,
  );

/** The controller, created once the consumer's nodes are known: its options read them. */
export function ctl(s: State): Dyn | undefined {
  const k = of(s);
  const root = s.r;
  if (s.c === undefined && s.f.ctl) {
    root.o ??= (root.d.o && s.m(root, root.d.o)) || s.h;
    root.f ??= (root.d.fw && s.m(root, root.d.fw)) || root.o;
    s.c = s.f.ctl(new X(s, root));
    k.fresh = true;
    queueMicrotask(() => {
      k.fresh = false;
    });
  }
  if (s.c !== undefined && !k.o) {
    const off = (s.c as Dyn).subscribe?.(() => s.u());
    k.o = typeof off === "function" ? (off as unknown as () => void) : () => {};
  }
  return s.c as Dyn | undefined;
}

/** The controller made again at the next render, and what was made with it: its behaviors. */
export function restart(s: State): void {
  const k = of(s);
  k.o?.();
  k.o = undefined;
  s.c = undefined;
  s.k.clear();
  for (const n of s.I.values()) {
    for (const run of n.b) run.dispose();
    n.b.length = 0;
  }
}

/** A root model's value. */
export function mv(s: State, name: string): unknown {
  const given = ov(s, name);
  if (given !== undefined) return given;
  const model = s.f.models?.[name];
  if (!model) return undefined;
  if (s.c !== undefined) {
    const value = model[2](new X(s, s.r));
    // A list Core keeps as a set is an array on the element, as its kind says.
    return model[0] & 8 && value instanceof Set ? [...value] : value;
  }
  return model[3] ? s.p(s.r, model[3]) : undefined;
}

/** A part's own model. */
export function lv(s: State, n: Inst, name: string): unknown {
  if (n.l.has(name)) return n.l.get(name);
  const from = n.d.lm?.[name]?.[1];
  return from ? s.p(n, from) : undefined;
}

/**
 * A model a user asked to change: its event first, on the part's element (the element itself
 * for a root model), which can say no; then the value, held by the element from then on.
 */
export function ch(s: State, n: Inst | undefined, name: string, next: unknown): void {
  const own = n?.d.lm?.[name];
  const part = own ? n : undefined;
  const before = part
    ? lv(s, part, name)
    : ov(s, name) !== undefined
      ? mv(s, name)
      : of(s).shown.get(name);
  const allowed = (part?.e ?? s.h).dispatchEvent(
    new CustomEvent(own?.[0] ?? s.f.models?.[name]?.[1] ?? `${kebab(name)}-change`, {
      detail: next,
      bubbles: true,
      composed: true,
      cancelable: true,
    }),
  );
  const value = allowed ? next : before;
  if (part) part.l.set(name, value);
  else (s.L.has(name) ? s.L : s.H).set(name, value);
  of(s).first.delete(name);
  s.u();
}

/** What the core asks of the controller and the models (`Family.cb`). */
export const binding: Binding = {
  w: waits,
  e: ctl,
  d(s) {
    const { first } = of(s);
    for (const name of first) s.H.delete(name);
    first.clear();
  },
  b(s) {
    const { renewed } = of(s);
    for (const [name, model] of Object.entries(s.f.models ?? {})) {
      if (!model[4] || s.c === undefined) continue;
      const now = Boolean(model[4](new X(s, s.r)));
      if (now && !renewed.has(name)) s.H.delete(name);
      if (now) renewed.add(name);
      else renewed.delete(name);
    }
    for (const name of Object.keys(s.f.models ?? {}))
      if (!s.L.has(name) && !s.H.has(name)) {
        const value = mv(s, name);
        if (value !== undefined) {
          s.H.set(name, value);
          of(s).first.add(name);
        }
      }
  },
  a(s) {
    for (const name of Object.keys(s.f.models ?? {})) of(s).shown.set(name, mv(s, name));
  },
  mv,
  // Set by the page's script right after the HTML (a calendar's range): the controller, made as
  // the element went up a moment ago, is made again with it, as Core reads some options once.
  // Nothing a user did can be lost: no event has run since.
  g(s) {
    if (of(s).fresh && s.c !== undefined) restart(s);
  },
  o(s) {
    const k = of(s);
    k.o?.();
    k.o = undefined;
  },
};
