import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { mcpPackageName } from "./package-name.js";
import { registryLoaders } from "./registry-sources.js";
import type { RegistryComponentSchema, RegistryIndex } from "./registry-types.js";

export type {
  RegistryComponentSchema,
  RegistryExampleSchema,
  RegistryIndex,
  RegistryPropSchema,
  RegistryRuntimeMetadata,
} from "./registry-types.js";

const REMOTE_BASE = "https://ui.wei-dev.com/registry";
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
/** Reads the registry from `registryDir` (or the bundled copy), else from the docs site. */
function localOrRemote(registryDir?: string) {
  const dir = registryDir ?? defaultRegistryDir();
  return registryLoaders(
    async <T>(file: string) =>
      (await readLocalJson<T>(join(dir, file))) ??
      (await fetchRemoteJson<T>(`${REMOTE_BASE}/${file}`)),
  );
}
export function defaultLoadIndex(registryDir?: string): () => Promise<RegistryIndex> {
  return localOrRemote(registryDir).loadIndex;
}
export function defaultLoadComponent(
  registryDir?: string,
): (name: string) => Promise<RegistryComponentSchema> {
  return localOrRemote(registryDir).loadComponent;
}
