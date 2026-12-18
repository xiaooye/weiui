/*
 * A part whose content holds items it tells its controller of (`collect`), or numbers
 * (`numbers`): the items as the page has them, in page order, an item the page hides left out.
 */
import { ctext, type Dyn, type Inst, type State } from "./element.js";
import { byPlace, of } from "./parts.js";
import { consumerAttribute } from "./patch.js";
import { same } from "./same.js";

/** How a part collects: the item parts, the method or option that takes them, and by what. */
export interface Collect {
  readonly p: readonly string[];
  readonly i: string;
  readonly b: "declared" | "index" | "props";
  readonly f?: readonly string[];
}

const items = (s: State, names: readonly string[], around: Inst) =>
  names.flatMap((name) => of(s, name, around.e)).sort((a, b) => byPlace(a.e, b.e));

/** Numbers the item parts inside each `part` by their place, read there as `index()`. */
export function number(s: State, part: string, names: readonly string[]): void {
  for (const n of of(s, part)) for (const [at, item] of items(s, names, n).entries()) item.i = at;
}

/** Tells the controller of the items inside each `part`, when they changed. */
export function collect(s: State, part: string, spec: Collect): void {
  for (const n of of(s, part)) {
    const found = items(s, spec.p, n);
    const fields = (item: Inst) =>
      Object.fromEntries((spec.f ?? []).map((field) => [field, s.p(item, field)]));
    let list: Record<string, unknown>[];
    if (spec.b === "declared")
      list = found
        .filter((item) => consumerAttribute(item.e, "hidden") === null)
        .map((item) => {
          const label = ctext(item.e);
          const value = s.p(item, "value");
          return {
            value: value === undefined || value === null ? label : String(value),
            label,
            disabled: Boolean(s.p(item, "disabled")),
            ...fields(item),
          };
        });
    else {
      list = found.map((item, at) => {
        item.i = at;
        return {
          value: String(at),
          label: ctext(item.e),
          disabled: Boolean(s.p(item, "disabled")),
        };
      });
      if (spec.b === "props")
        for (const name of spec.p) s.k.set(`collected:${name}`, items(s, [name], n).map(fields));
    }
    const told = `collect:${part}`;
    if (s.c !== undefined && !same(s.k.get(told), list)) {
      s.k.set(told, list);
      (s.c as Dyn)[spec.i]?.(list);
    }
  }
}

/** What a hand-written fragment is given: the controller, and the owner's value of a model. */
export interface FragmentHost<Controller> {
  readonly controller: Controller;
  /** The owner's value of a model: `undefined` while the element holds it itself. */
  owner(model: string): unknown;
}

/** A hand-written fragment (`src/fragments`), made once per controller and run before each render. */
export function fragment(
  s: State,
  name: string,
  make: (host: FragmentHost<never>) => () => void,
): void {
  let run = s.k.get(`fragment:${name}`) as (() => void) | undefined;
  // Before the controller is created, there is nothing to run it on.
  if (!run && s.c === undefined) return;
  if (!run) {
    run = make({ controller: s.c as never, owner: (model) => s.L.get(model) });
    s.k.set(`fragment:${name}`, run);
  }
  run();
}
