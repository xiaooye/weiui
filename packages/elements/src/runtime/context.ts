/*
 * Another component a part reads (`context`), where it is an element (`cctx.ts`: one written as
 * HTML).
 */
import { type Dyn, stateOf, type X } from "./element.js";
import { ch, ctl, lv, waits } from "./models.js";

/** What is rendered away from its `<wui-x>` (`hosted.ts`), each with the element it stands for. */
export const standsFor = new WeakMap<Element, Element>();

/**
 * The nearest `tag` element around the part — the element itself, for a part of its own family —
 * as its parts read it: its controller, or, for a family with none, what its root provides (a
 * prop; its own model, with `set<Name>(next)`). This element updates after it from then on.
 */
export function ctx(x: X, tag: string): Dyn | undefined {
  const parent = x.n.e.parentElement;
  const around = parent?.closest(tag) ?? (parent && standsFor.get(parent));
  const s = around ? stateOf(around) : undefined;
  if (!s) return undefined;
  if (s !== x.s) s.D.add(x.s);
  if (s.f.ctl) return waits(s) ? undefined : ctl(s);
  const root = s.r;
  const given: Record<string, unknown> = {};
  for (const name of root.d.pv ?? []) {
    given[name] = root.d.lm?.[name] ? lv(s, root, name) : s.p(root, name);
    if (root.d.lm?.[name])
      given[`set${name.charAt(0).toUpperCase()}${name.slice(1)}`] = (next: unknown) =>
        ch(s, root, name, next);
  }
  return given as unknown as Dyn;
}
