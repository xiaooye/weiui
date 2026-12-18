import { type Dyn, type Inst, type Run, type State, X } from "./element.js";
import type { Read } from "./moves.js";
import { same } from "./same.js";

/**
 * `syncs`: the controller told each value it cannot read itself, at first and as it changes; a
 * `list(...)` is the method's arguments.
 */
export function syncs(s: State, n: Inst, spec: readonly (readonly [string, Read, 1?])[]): Run {
  const told = new Map<string, unknown>();
  return {
    before() {
      for (const [method, read, spread] of spec) {
        const value = read(new X(s, n));
        if (told.has(method) && same(told.get(method), value)) continue;
        told.set(method, value);
        (s.c as Dyn)[method]?.(...(spread ? (value as unknown[]) : [value]));
      }
    },
    dispose() {
      told.clear();
    },
  };
}
