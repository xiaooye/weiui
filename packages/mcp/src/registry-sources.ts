import { getComponentMetadata } from "@weiui/core/registry";
import type {
  RegistryComponentSchema,
  RegistryIndex,
  RegistryRuntimeMetadata,
} from "./registry-types.js";

/** The runtime facts Core holds for a component: portability, parts, frameworks, status. */
function runtime(name: string): RegistryRuntimeMetadata | undefined {
  const m = getComponentMetadata(name);
  return m
    ? { portability: m.portability, parts: m.parts, frameworks: m.frameworks, status: m.status }
    : undefined;
}
/**
 * The registry loaders over any source of its files (`index.json`, `<Name>.json`), given as a
 * reader: each record gets the runtime facts Core holds. A host without a file system (a Worker
 * serving the MCP endpoint) passes a reader over its static assets.
 */
export function registryLoaders(read: <T>(file: string) => Promise<T>): {
  loadIndex: () => Promise<RegistryIndex>;
  loadComponent: (name: string) => Promise<RegistryComponentSchema>;
} {
  return {
    loadIndex: async () => {
      const base = await read<RegistryIndex>("index.json");
      return {
        ...base,
        components: base.components.map((item) => ({ ...item, runtime: runtime(item.name) })),
      };
    },
    loadComponent: async (name) => {
      const base = await read<RegistryComponentSchema>(`${name}.json`);
      return { ...base, runtime: runtime(base.name) };
    },
  };
}
