// Type-level contracts of every hook `@weiui/react/headless` exports, checked by `typecheck` (tsc),
// not by Vitest: a broken one fails the type check naming the hook and the option. The hooks are
// every `use…` export of the entry, so a new hook is checked the moment it is exported. The same
// rules as Core's controllers (packages/core/src/__tests__/types.test-d.ts; a runtime may not
// import Core's tests, so the few helper types are repeated here):
// - every `on…` callback of a hook's options is typed: neither it nor any parameter is `any`;
// - a controlled option `x` that has `defaultX` takes the same value, and what `onXChange` is
//   called with is such a value;
// - the hook does not return `any`.
import type * as Headless from "../index";

type IsAny<T> = 0 extends 1 & T ? true : false;
type ValueOf<T> = T extends (...args: never[]) => infer Result ? Result : T;
type Held<T> = Exclude<ValueOf<Exclude<T, undefined>>, undefined>;
type Same<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false;

type OptionFailures<Options, Owner extends string> = {
  [Key in keyof Options & string]-?: string extends Key
    ? never
    :
        | (Key extends `on${string}`
            ? IsAny<Options[Key]> extends true
              ? `${Owner}.${Key}: any`
              : NonNullable<Options[Key]> extends (...args: infer Args) => unknown
                ? {
                    [Index in keyof Args]: IsAny<Args[Index]> extends true
                      ? `${Owner}.${Key}: parameter ${Index & string} is any`
                      : never;
                  }[number]
                : never
            : never)
        | (`default${Capitalize<Key>}` extends keyof Options
            ? Same<
                Held<Options[Key]>,
                Held<Options[`default${Capitalize<Key>}` & keyof Options]>
              > extends true
              ? never
              : `${Owner}.${Key}: its value and default${Capitalize<Key>} differ`
            : never)
        | (`default${Capitalize<Key>}` extends keyof Options
            ? `on${Capitalize<Key>}Change` extends keyof Options
              ? NonNullable<Options[`on${Capitalize<Key>}Change` & keyof Options]> extends (
                  value: infer Given,
                  ...rest: never[]
                ) => unknown
                ? [Given] extends [Held<Options[Key]>]
                  ? never
                  : `${Owner}.on${Capitalize<Key>}Change: not called with ${Key}'s value`
                : never
              : never
            : never);
}[keyof Options & string];

type HookFailures<Module> = {
  [Name in keyof Module & `use${string}`]: Module[Name] extends (
    ...args: infer Args
  ) => infer Returned
    ?
        | (Args extends [] ? never : OptionFailures<NonNullable<Args[0]>, Name>)
        | (IsAny<Returned> extends true ? `${Name}: returns any` : never)
    : never;
}[keyof Module & `use${string}`];

type NoFailures<Failures> = [Failures] extends [never] ? true : Failures;
type Expect<Value extends true> = Value;

export type HeadlessHookContracts = Expect<NoFailures<HookFailures<typeof Headless>>>;
// The hooks are found (an empty list would pass anything).
export type FindsHooks = Expect<"useDialog" extends keyof typeof Headless ? true : false>;
