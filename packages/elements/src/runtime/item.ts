/*
 * `item(name)`: what an `each` around names, else what the nearest part around it that provides
 * it gives (its prop, its own model, or its own value).
 */
import { type Dyn, X } from "./element.js";

/** What an `each` names, else what the part around it gives (`item`): its prop, model or own value. */
export function it(x: X, name: string): Dyn {
  if (x.i?.has(name)) return x.i.get(name) as Dyn;
  for (let up = x.n.u; up; up = up.u)
    if (up.d.pv?.includes(name))
      return (
        up.d.ov?.[name]
          ? up.d.ov[name](new X(x.s, up))
          : up.d.lm?.[name]
            ? up.l.has(name)
              ? up.l.get(name)
              : up.d.lm[name][1]
                ? x.s.p(up, up.d.lm[name][1] as string)
                : undefined
            : x.s.p(up, name)
      ) as Dyn;
  return undefined as unknown as Dyn;
}
