/*
 * Type-level check, run by the package's `typecheck` (tsc over src), not by Vitest: no generated
 * component's prop is `any`. Vue computes a component's props from its runtime declaration
 * (`type: X as PropType<T>`), so a declaration Vue cannot read turns the prop into `any` with no
 * error anywhere; this names the component and the prop when one does. A prop meant to take any
 * value is `unknown`, not `any`. (An emit handler prop, `onX?: (...args) => any`, is Vue's own
 * typing of the handler's return: the prop is a function type, not `any`.)
 */
import type * as Ai from "../ai";
import type * as Main from "../index";

type IsAny<T> = 0 extends 1 & T ? true : false;
type PropsOf<C> = C extends abstract new (
  ...args: never
) => { $props: infer Props }
  ? Props
  : never;
/** The props of `C` whose type is `any`, by name. */
type AnyProps<C> = {
  [Name in keyof PropsOf<C>]-?: IsAny<PropsOf<C>[Name]> extends true ? Name : never;
}[keyof PropsOf<C>];
/** `component.prop` for every prop of every component in `Entry` that is `any`. */
type Offenders<Entry> = {
  [Name in keyof Entry & string]: [PropsOf<Entry[Name]>] extends [never]
    ? never // not a component (a function, a context, a constant)
    : `${Name}.${AnyProps<Entry[Name]> & string}`;
}[keyof Entry & string];

/** `true` when nothing offends; otherwise the offenders, which `true` is not assignable to. */
type NoneOf<Names> = [Names] extends [never] ? true : Names;

// A failure here names the offending `Component.prop`s in the error.
export const mainHasNoAnyProp: NoneOf<Offenders<typeof Main>> = true;
export const aiHasNoAnyProp: NoneOf<Offenders<typeof Ai>> = true;
