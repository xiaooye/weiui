import { type LintWarning, lintCode } from "../lint.js";
import type { RegistryComponentSchema, RegistryIndex } from "../registry-types.js";

export interface CheckUsageDeps {
  /**
   * The registry index and component records. With them the rules also know every name the React
   * package exports and the React props each component declares; without them they use what
   * `@weiui/core` knows.
   */
  loadIndex?: () => Promise<RegistryIndex>;
  loadComponent?: (name: string) => Promise<RegistryComponentSchema>;
}

export interface CheckUsageInput {
  /** Raw TSX source to check. */
  code: string;
}

export interface CheckUsageOutput {
  warnings: LintWarning[];
}

/** Check a TSX snippet against the WeiUI usage rules (`WUI001`…). */
export async function checkUsage(
  deps: CheckUsageDeps,
  input: CheckUsageInput,
): Promise<CheckUsageOutput> {
  const index = await deps.loadIndex?.().catch(() => undefined);
  const exports = index?.components.flatMap((entry) => entry.exports ?? [entry.name]);
  // Only the components the snippet names are loaded: their records hold the declared props.
  const used = new Set(input.code.match(/<([A-Z][A-Za-z0-9]*)/g)?.map((tag) => tag.slice(1)));
  const props = new Map<string, readonly string[]>();
  if (deps.loadComponent)
    await Promise.all(
      [...used].map(async (name) => {
        try {
          const record = await deps.loadComponent?.(name);
          if (record)
            props.set(
              name,
              record.props.map((prop) => prop.name),
            );
        } catch {
          // No record for that name: the rules fall back to Core's specification.
        }
      }),
    );
  return {
    warnings: lintCode(input.code, {
      ...(exports ? { exports } : {}),
      props: (component) => props.get(component),
    }),
  };
}
