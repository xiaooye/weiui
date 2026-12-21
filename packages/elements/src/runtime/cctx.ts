/* Another component a part reads (`context`), where it is written as HTML with its classes. */
import { type Dyn, kebab, type X } from "./element.js";

/** The props of the nearest component written as HTML with `className` around: its `data-*`. */
export function cctx(x: X, className: string, provides: readonly string[]): Dyn | undefined {
  const around = x.s.h.parentElement?.closest(`.${className}`);
  if (!around) return undefined;
  return Object.fromEntries(
    provides.map((name) => [name, around.getAttribute(`data-${kebab(name)}`) ?? undefined]),
  ) as unknown as Dyn;
}
