/*
 * The Elements side of WeiUI's diagnostics (the checks are Core's, `diagnostics-checks.ts`), as
 * two page behaviors. Each asks `process.env.NODE_ENV`, written as that exact expression so that
 * a bundler replaces it: in a production build the check, its messages and Core's reporting fall
 * out of the bundle. A page that loads the elements with no bundler has no `process`: the checks
 * are then silent rather than an error.
 */
import { diagnosePart, type PartChecks, registerUniqueValue } from "@weiui/core/dom";
import { type Inst, type Run, type State, X } from "./element.js";

declare const process: { env: { NODE_ENV?: string } };

/**
 * A page with no bundler has no `process`: reading it throws, and the checks are then silent.
 * Anything else a check throws is its own.
 */
function unlessNoProcess(error: unknown): void {
  if (!(error instanceof ReferenceError)) throw error;
}

/**
 * `checks`: the part's element — its own, or (`f`) the one the consumer's attributes go to — is
 * checked once, after the render that first has it (WUI102, WUI103, WUI104, WUI108).
 */
export function checks(s: State, n: Inst, spec: { c: PartChecks; f?: 1 }): Run {
  let seen: Element | null = null;
  return {
    after() {
      const element = (spec.f ? n.f : n.o) ?? n.o ?? n.e;
      const rendered = () => n.d.when === undefined || Boolean(n.d.when(new X(s, n)));
      // A part that is not rendered now (a closed dialog's content) is checked once it is.
      if (element === seen || !rendered()) return;
      seen = element;
      // The condition is written here, not in a helper: a production build then drops the check
      // and Core's code with it.
      try {
        if (process.env.NODE_ENV !== "production")
          // Once the parts around it have rendered too: a dialog's title names it in a later pass.
          queueMicrotask(() => {
            // Closed again before this ran (a click in the same task): what it read then is a
            // closed part's, its name taken off with the rest. Checked when it renders next.
            if (!rendered()) {
              if (seen === element) seen = null;
              return;
            }
            if (element.isConnected) diagnosePart(element, spec.c);
          });
      } catch (error) {
        unlessNoProcess(error);
      }
    },
    dispose() {},
  };
}

/**
 * `unique`: one choice of its group, told apart by its `value`: registered with the family's
 * element while the part lives, and WUI107 when another part of it holds the same value.
 */
export function unique(s: State, n: Inst, spec: readonly [component: string, item: string]): Run {
  let held: string | undefined;
  let leave: (() => void) | undefined;
  return {
    after() {
      try {
        if (process.env.NODE_ENV !== "production") {
          const value = String(s.p(n, "value") ?? "");
          if (value === held) return;
          held = value;
          leave?.();
          leave = registerUniqueValue(s, spec[0], spec[1], value);
        }
      } catch (error) {
        unlessNoProcess(error);
      }
    },
    dispose() {
      leave?.();
      leave = undefined;
      held = undefined;
    },
  };
}
