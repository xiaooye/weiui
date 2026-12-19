// Type-level contracts of every Core controller, checked by `typecheck` (tsc), not by Vitest: a
// broken one fails the type check with the factory and the option it names. Nothing here is a
// list: the factories are every `create…` export of the controllers entry, so a new controller is
// checked the moment it is exported.
//
// For each factory's options:
// - every `on…` callback is typed: neither it nor any of its parameters is `any`;
// - a controlled option `x` that has `defaultX` takes the same value as it (a getter's or a
//   `Live`'s value counts as the value), and what its `onXChange` is called with is such a value
//   (it may be narrower: a calendar is never cleared through `onValueChange`);
// and the controller it returns is not `any`.
import type * as Controllers from "../controllers";

/** `true` when `T` is `any`. */
export type IsAny<T> = 0 extends 1 & T ? true : false;
/** The value an option gives: a getter's or a `Live`'s result, or the option itself. */
type ValueOf<T> = T extends (...args: never[]) => infer Result ? Result : T;
/** The value an optional option holds when it is given. */
type Held<T> = Exclude<ValueOf<Exclude<T, undefined>>, undefined>;
type Same<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false;

/** What is wrong with one options type, as `"<owner>.<option>: <what>"` strings. */
export type OptionFailures<Options, Owner extends string> = {
  // An index signature (`[name: string]: …`) names no option.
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

/** What is wrong with every factory of a module whose names match `Prefix…`. */
export type FactoryFailures<Module, Prefix extends string> = {
  [Name in keyof Module & `${Prefix}${string}`]: Module[Name] extends (
    ...args: infer Args
  ) => infer Returned
    ?
        | OptionFailures<NonNullable<Args[0]>, Name>
        | (IsAny<Returned> extends true ? `${Name}: returns any` : never)
    : never;
}[keyof Module & `${Prefix}${string}`];

/** `true`, or the failures themselves, which the error then names. */
export type NoFailures<Failures> = [Failures] extends [never] ? true : Failures;
type Expect<Value extends true> = Value;

export type CoreControllerContracts = Expect<
  NoFailures<FactoryFailures<typeof Controllers, "create">>
>;

// The checks catch what they say they catch.
// `any` without writing it (the linter rejects the word): what JSON.parse returns.
type Untyped = ReturnType<typeof JSON.parse>;
type Broken = {
  onOpenChange?: (details: Untyped) => void;
  onSelect?: Untyped;
  value?: () => string | undefined;
  defaultValue?: number;
  onValueChange?: (value: number) => void;
};
export type CatchesBrokenOptions = Expect<
  Same<
    OptionFailures<Broken, "broken">,
    | "broken.onOpenChange: parameter 0 is any"
    | "broken.onSelect: any"
    | "broken.value: its value and defaultValue differ"
    | "broken.onValueChange: not called with value's value"
  >
>;
type Sound = {
  open?: () => boolean | undefined;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
};
export type PassesSoundOptions = Expect<Same<OptionFailures<Sound, "sound">, never>>;
// …and the factories are found (an empty list would pass anything).
export type FindsFactories = Expect<
  "createDialogController" extends keyof typeof Controllers & `create${string}` ? true : false
>;
