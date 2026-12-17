import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { getComponentMetadata } from "@weiui/core/registry";
import { mcpPackageName } from "./package-name.js";
import type {
  RegistryComponentSchema,
  RegistryIndex,
  RegistryRuntimeMetadata,
} from "./registry-types.js";

export type {
  RegistryComponentSchema,
  RegistryExampleSchema,
  RegistryIndex,
  RegistryPropSchema,
  RegistryRuntimeMetadata,
} from "./registry-types.js";

const REMOTE_BASE = "https://ui.wei-dev.com/registry";
function runtime(name: string): RegistryRuntimeMetadata | undefined {
  const m = getComponentMetadata(name);
  return m
    ? { portability: m.portability, parts: m.parts, frameworks: m.frameworks, status: m.status }
    : undefined;
}
function defaultRegistryDir(): string {
  if (process.env.WEIUI_MCP_REGISTRY_DIR) return process.env.WEIUI_MCP_REGISTRY_DIR;
  const here = dirname(fileURLToPath(import.meta.url));
  return resolve(here, "..", "registry");
}
async function readLocalJson<T>(path: string): Promise<T | null> {
  if (!existsSync(path)) return null;
  return JSON.parse(await readFile(path, "utf-8")) as T;
}
async function fetchRemoteJson<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok)
    throw new Error(`[${mcpPackageName}] failed to fetch ${url}: ${res.status} ${res.statusText}`);
  return (await res.json()) as T;
}
export function defaultLoadIndex(registryDir?: string): () => Promise<RegistryIndex> {
  const dir = registryDir ?? defaultRegistryDir();
  return async () => {
    const base =
      (await readLocalJson<RegistryIndex>(join(dir, "index.json"))) ??
      (await fetchRemoteJson<RegistryIndex>(`${REMOTE_BASE}/index.json`));
    return {
      ...base,
      components: base.components.map((item) => ({ ...item, runtime: runtime(item.name) })),
    };
  };
}
export function defaultLoadComponent(
  registryDir?: string,
): (name: string) => Promise<RegistryComponentSchema> {
  const dir = registryDir ?? defaultRegistryDir();
  return async (name) => {
    const base =
      (await readLocalJson<RegistryComponentSchema>(join(dir, `${name}.json`))) ??
      (await fetchRemoteJson<RegistryComponentSchema>(`${REMOTE_BASE}/${name}.json`));
    return { ...base, runtime: runtime(base.name) };
  };
}
