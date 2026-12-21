import { existsSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { packageName } from "@weiui/core/distribution";
import { componentRegistry } from "@weiui/core/registry";
import { buildSync } from "esbuild";
import { reactExport } from "../../../packages/mcp/src/component-export";
import type { ApiRuntime, RuntimeEntry, RuntimeMatrix } from "../src/lib/api-reference-types";

export const runtimes: readonly ApiRuntime[] = ["react", "vue", "svelte", "elements"];
const packages = fileURLToPath(new URL("../../../packages/", import.meta.url));
type Entry = { types?: string; import?: string; svelte?: string; default?: string };

/** Inspect the built ESM barrels, without executing browser code or importing a Svelte file in Node.
 * check:parity independently verifies value exports in the declarations. */
function entriesOf(runtime: ApiRuntime, assembled?: string) {
  const dir = assembled ? resolve(assembled) : join(packages, runtime);
  const manifest = JSON.parse(readFileSync(join(dir, "package.json"), "utf8")) as {
    exports: Record<string, Entry>;
  };
  const entries = new Map<string, string>();
  for (const [key, entry] of Object.entries(manifest.exports)) {
    if (assembled && key !== `./${runtime}` && !key.startsWith(`./${runtime}/`)) continue;
    const file = entry.import ?? entry.svelte ?? entry.default;
    if (!file || key.includes("headless") || !file.endsWith(".js")) continue;
    if (!entry.types || !existsSync(join(dir, entry.types)))
      throw new Error(`Missing declaration for ${runtime} ${key}`);
    entries.set(key.slice(assembled ? runtime.length + 2 : 1), file);
  }
  const build = buildSync({
    absWorkingDir: dir,
    entryPoints: [...entries.values()],
    outdir: "matrix",
    write: false,
    bundle: true,
    format: "esm",
    packages: "external",
    metafile: true,
    loader: { ".svelte": "empty", ".css": "empty" },
  });
  const exports = new Map<string, Set<string>>();
  for (const output of Object.values(build.metafile.outputs)) {
    if (output.entryPoint) exports.set(output.entryPoint, new Set(output.exports));
  }
  return [...entries].map(([suffix, file]) => ({
    suffix,
    path: `${packageName}/${runtime}${suffix}`,
    names: exports.get(file.replace(/^\.\//, "")),
  }));
}

/** Use the styled entry for docs and the direct family entry for unbundled Elements. */
export function runtimeMatrix(
  assembled?: string,
  exportsByPath?: Map<string, Set<string>>,
): RuntimeMatrix {
  const matrix: RuntimeMatrix = {};
  for (const runtime of runtimes) {
    const entries = entriesOf(runtime, assembled);
    for (const entry of entries) if (entry.names) exportsByPath?.set(entry.path, entry.names);
    for (const { name, frameworks, status } of componentRegistry) {
      const value =
        runtime === "elements" ? `define${name === "Stepper" ? "Step" : name}` : reactExport(name);
      const found = entries.filter((entry) => entry.names?.has(value));
      const direct =
        runtime === "elements"
          ? found.find((e) => e.suffix !== "" && e.suffix !== "/ai")
          : undefined;
      const main = found.filter((e) => e !== direct);
      if (
        frameworks[runtime] !== Boolean(found.length) ||
        main.length > 1 ||
        (found.length && (!main[0] || (runtime === "elements" && !direct)))
      )
        throw new Error(
          `Registry/export mismatch: ${name} in ${runtime} (${found.map((e) => e.path).join(", ")})`,
        );
      const entry: RuntimeEntry = main[0]
        ? {
            support: status === "stable" ? "available" : "restricted",
            status,
            value,
            importPath: main[0].path,
            ...(direct ? { directPath: direct.path } : {}),
          }
        : { support: "missing", status };
      matrix[name] ??= {};
      matrix[name][runtime] = entry;
    }
  }
  return matrix;
}
