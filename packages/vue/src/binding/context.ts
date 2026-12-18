import { type InjectionKey, inject, provide } from "vue";

/**
 * What a compound component's root shares with its parts: `provide` it in the root, `use` it in
 * a part, which throws when it is rendered outside its root.
 */
export function createContext<Value>(root: string) {
  const key: InjectionKey<Value> = Symbol(root);
  return {
    provide: (value: Value) => provide(key, value),
    use(part: string): Value {
      const value = inject(key, null);
      if (value === null) throw new Error(`<${part}> must be rendered inside <${root}>`);
      return value;
    },
    /** What the nearest root provides, or `null` outside one: for a part that works alone too. */
    optional: (): Value | null => inject(key, null),
  };
}
