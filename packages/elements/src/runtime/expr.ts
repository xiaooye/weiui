/*
 * The few expressions of a blueprint that are more than an operator, each its own export.
 */
import type { Dyn } from "./element.js";

/** `math(op, a, b)`. */
export function math(op: string, a: unknown = 0, b: unknown = 0): Dyn {
  const x = Number(a);
  const y = Number(b);
  const result: Record<string, number | boolean> = {
    "+": x + y,
    "-": x - y,
    "*": x * y,
    "/": x / y,
    "<": x < y,
    "<=": x <= y,
    ">": x > y,
    ">=": x >= y,
    min: Math.min(x, y),
    max: Math.max(x, y),
    round: Math.round(x),
  };
  return (op in result ? result[op] : Number.NaN) as unknown as Dyn;
}

/** `range(count)`: 1 to `count`. */
export const range = (count: unknown): Dyn =>
  Array.from({ length: Math.max(0, Number(count) || 0) }, (_, at) => at + 1) as unknown as Dyn;

/** `empty(list)`. */
export const empty = (value: unknown): boolean => !Array.isArray(value) || value.length === 0;

/** `concat(...)`: nothing when a piece is nothing. */
export const concat = (...pieces: unknown[]): Dyn =>
  (pieces.some((piece) => piece === undefined || piece === null)
    ? undefined
    : pieces.join("")) as unknown as Dyn;

/** `invoke(of, ...args)`: `of` called, where it is a function. */
export const invoke = (of: unknown, ...args: unknown[]): Dyn =>
  (typeof of === "function" ? of(...args) : undefined) as Dyn;

/** `invoke(get(of, key), ...args)`: the method `key` of `of` called on it, where it is one. */
export const method = (of: unknown, key: string, ...args: unknown[]): Dyn => {
  const found = (of as Record<string, unknown> | null | undefined)?.[key];
  return (typeof found === "function" ? found.apply(of, args) : undefined) as Dyn;
};
