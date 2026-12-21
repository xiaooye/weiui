import { componentVariantValues } from "./spec/variants.generated";

type Fields = typeof componentVariantValues;

/** Static variant defaults by blueprint part. Missing fields inherit the enclosing scope. */
export type ComponentDefaults = {
  readonly [Part in keyof Fields]?: {
    readonly [Key in keyof Fields[Part]]?: Fields[Part][Key] extends readonly (infer Value)[]
      ? Value
      : never;
  };
};

/** Apply a local layer to already resolved defaults. Never copy arbitrary props from a caller. */
export function mergeComponentDefaults(
  outer: ComponentDefaults | undefined,
  local: ComponentDefaults | undefined,
): ComponentDefaults | undefined {
  if (!local) return outer;
  const merged: Record<string, object> = { ...outer };
  for (const part of Object.keys(local) as (keyof Fields)[]) {
    if (!Object.hasOwn(componentVariantValues, part)) continue;
    const given = local[part];
    if (!given || typeof given !== "object") continue;
    const fields: Record<string, readonly unknown[]> = componentVariantValues[part];
    const values: Record<string, unknown> = { ...outer?.[part] };
    for (const [key, value] of Object.entries(given)) {
      if (Object.hasOwn(fields, key) && fields[key]?.includes(value)) values[key] = value;
    }
    merged[part] = values;
  }
  return merged;
}
