import { type InjectionKey, inject, provide } from "vue";
import { outsideRoot } from "./diagnostics";

/**
 * What a compound component's root shares with its parts: `provide` it in the root, `use` it in
 * a part, which throws (WUI101) when it is rendered outside its root.
 */
export function createContext<Value>(root: string) {
  const key: InjectionKey<Value> = Symbol(root);
  return {
    provide: (value: Value) => provide(key, value),
    use(part: string): Value {
      const value = inject(key, null);
      if (value === null) outsideRoot(root, part);
      return value;
    },
    /** What the nearest root provides, or nothing outside one: for a part that works alone too. */
    optional: (): Value | undefined => inject(key, undefined),
  };
}
