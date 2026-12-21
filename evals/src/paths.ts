import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

/** The repository root and the places the grader reads built packages from. */
export const EVALS = join(dirname(fileURLToPath(import.meta.url)), "..");
export const ROOT = join(EVALS, "..");
export const PACKAGES = join(ROOT, "packages");
export const TASKS_DIR = join(EVALS, "tasks");
export const REFERENCE_DIR = join(EVALS, "reference");
export const WRONG_DIR = join(EVALS, "wrong");
export const REGISTRY_DIR =
  process.env.WEIUI_MCP_REGISTRY_DIR ?? join(ROOT, "apps", "docs", "public", "registry");

/** Where a runtime's own dependencies live: a package that has them installed. */
export const dependencyHome = (runtime: "react" | "vue" | "svelte" | "elements") =>
  join(PACKAGES, runtime === "elements" ? "react" : runtime, "node_modules");

export const nodeModule = (home: string, name: string) => join(home, ...name.split("/"));

/** The built entry (JS) of a package of this repository. */
export const builtEntry = (pkg: string, file = "index.js") => join(PACKAGES, pkg, "dist", file);

export function requireBuilt(): void {
  const missing = ["react", "core", "mcp"].filter(
    (pkg) => !existsSync(join(PACKAGES, pkg, "dist", "index.js")),
  );
  if (missing.length > 0)
    throw new Error(`Build first (pnpm build): no dist for ${missing.join(", ")}.`);
}
