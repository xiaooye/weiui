// Run from the repository with pnpm exec tsx apps/docs/scripts/measure-components.ts.
// --write records a reviewed reference for the docs. These observations are not size budgets.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { componentSizes } from "./component-sizes";
import { runtimeMatrix } from "./runtime-matrix";

async function main() {
  const { values } = parseArgs({
    options: { write: { type: "boolean" }, out: { type: "string" }, assembled: { type: "string" } },
  });
  const dist =
    values.assembled ?? fileURLToPath(new URL("../../../packages/ui/dist/ui/", import.meta.url));
  const snapshot = new URL("../src/lib/component-sizes.jsonl", import.meta.url);
  const matrix = runtimeMatrix(dist);
  const result = await componentSizes(matrix, dist);
  if (values.out) writeFileSync(values.out, JSON.stringify(result));
  const rows = Object.entries(result.components)
    .sort(([a], [b]) => a.localeCompare(b, "en"))
    .flatMap(([name, byRuntime]) =>
      Object.entries(byRuntime).map(
        ([runtime, { importPath, value, importSource, bundled, direct }]) => ({
          name,
          runtime,
          importPath,
          value,
          importSource,
          bundled,
          ...(direct
            ? {
                direct: {
                  bytes: direct.bytes,
                  gzipBytes: direct.gzipBytes,
                  moduleCount: direct.moduleCount,
                  sharedRuntime: direct.sharedRuntime,
                  externalImports: direct.externalImports,
                },
              }
            : {}),
        }),
      ),
    );
  const { methodology, commonRuntime } = result;
  const text = [{ methodology, commonRuntime }, ...rows]
    .map((row) => JSON.stringify(row))
    .join("\n");
  if (values.write) writeFileSync(snapshot, `${text}\n`);
  if (values.out && !existsSync(snapshot)) {
    console.log(`${rows.length} bundles. No docs reference.`);
    return;
  }
  const current = readFileSync(snapshot, "utf8").replaceAll("\r\n", "\n").trimEnd();
  console.log(
    `${rows.length} bundles, ${rows.filter((r) => r.direct).length} direct module graphs. ${current === text ? "Matches" : "Differs from"} docs reference.`,
  );
}
main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
