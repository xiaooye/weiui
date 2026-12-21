import type { Scheduler } from "../controllers/shared";
import type { WeiDOMProps } from "../dom";

/*
 * How to call each Core controller, for the specification (`pnpm spec:update`): one entry per
 * `create<Name>Controller`, under `<Name>`. `create` makes it with minimal options. Each of
 * `states` gets a fresh controller and moves it into a state worth seeing; each of `variants`
 * makes one with other options. `args` gives the arguments for the part methods that take some: a
 * list of calls, or a function of the controller that returns them. A part method that needs no
 * arguments is called without them in every state anyway.
 *
 * What a part is follows from what these calls return: a state left out here is an attribute
 * missing from the specification.
 */

/** The part methods of a controller: `get<Part>Props`. */
export type PartMethod<C> = {
  [K in keyof C]: K extends `get${string}Props`
    ? C[K] extends (...args: never[]) => WeiDOMProps
      ? K
      : never
    : never;
}[keyof C];

export type PartArgs<C> = {
  readonly [K in PartMethod<C>]?: C[K] extends (...args: infer A) => WeiDOMProps
    ? readonly A[] | ((controller: C) => readonly A[])
    : never;
};

export interface ControllerSample<C> {
  create(): C;
  states?: Readonly<Record<string, (controller: C) => void>>;
  variants?: Readonly<Record<string, () => C>>;
  args?: PartArgs<C>;
}

/** A sample of any controller, as the introspection reads it. */
export interface AnySample {
  create(): object;
  states?: Readonly<Record<string, (controller: object) => void>>;
  variants?: Readonly<Record<string, () => object>>;
  args?: Readonly<Record<string, readonly unknown[][] | ((controller: object) => unknown[][])>>;
}

export function sample<C extends object>(entry: ControllerSample<C>): AnySample {
  return entry as unknown as AnySample;
}

/** Timers that never fire: the specification describes states, not what happens later. */
export const still: Scheduler = () => () => {};
