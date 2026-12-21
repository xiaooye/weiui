import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDocs, readDocsDir } from "@weiui/mcp/docs";

/**
 * The bundled documentation: the `docs/` folder `scripts/build-docs.mjs` writes into this
 * package. Without it (a source checkout that was not built) the same files are generated now
 * from Core and the registry by the same function, so the answer is the same either way.
 */
let cached: Map<string, string> | undefined;

/** The folder a built package has its docs in, or `undefined`. */
export function bundledDocsDir(): string | undefined {
  const here = dirname(fileURLToPath(import.meta.url));
  return [process.env.WEIUI_DOCS_DIR, join(here, "..", "docs"), join(here, "..", "..", "docs")]
    .filter((path): path is string => typeof path === "string")
    .find((path) => existsSync(join(path, "index.md")));
}

/** Every docs file by path (`components/Button.md`). */
export function bundledDocs(): Map<string, string> {
  if (cached) return cached;
  const dir = bundledDocsDir();
  cached = dir ? readDocsDir(dir) : buildDocs();
  return cached;
}
