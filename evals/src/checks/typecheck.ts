import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import ts from "typescript";
import { packageName } from "../../../packages/core/src/distribution";
import { dependencyHome, nodeModule, PACKAGES } from "../paths.js";
import type { Runtime } from "../types.js";

/** The scope of this repository's units; the published package (`packageName`) is accepted wherever they are. */
const INTERNAL_SCOPE = "@weiui";

/**
 * Type-checks produced files against the built packages (`packages/*\/dist/*.d.ts`), the way a
 * consumer's `tsc --noEmit` would: strict, with the package names mapped to the built types.
 * One program per runtime holds every solution of the run, so the library's declarations are
 * parsed once.
 */

function typesOf(pkg: string): Record<string, string[]> {
  const file = join(PACKAGES, pkg, "package.json");
  if (!existsSync(file)) return {};
  const manifest = JSON.parse(readFileSync(file, "utf8")) as {
    exports?: Record<string, { types?: string } | string>;
    types?: string;
  };
  const out: Record<string, string[]> = {};
  for (const [key, value] of Object.entries(manifest.exports ?? {})) {
    const types = typeof value === "string" ? undefined : value.types;
    if (!types || !key.startsWith(".")) continue;
    out[key === "." ? `${INTERNAL_SCOPE}/${pkg}` : `${INTERNAL_SCOPE}/${pkg}/${key.slice(2)}`] = [
      join(PACKAGES, pkg, types),
    ];
  }
  return out;
}

function pathMap(runtime: Runtime): Record<string, string[]> {
  const home = dependencyHome(runtime);
  const map: Record<string, string[]> = {};
  for (const pkg of ["react", "vue", "elements", "icons", "core", "tokens"])
    Object.assign(map, typesOf(pkg));
  const react = nodeModule(home, "@types/react");
  Object.assign(map, {
    react: [join(react, "index.d.ts")],
    "react/jsx-runtime": [join(react, "jsx-runtime.d.ts")],
    "react-dom": [join(nodeModule(home, "@types/react-dom"), "index.d.ts")],
    "react-dom/client": [join(nodeModule(home, "@types/react-dom"), "client.d.ts")],
  });
  if (runtime === "vue") map.vue = [join(nodeModule(home, "vue"), "dist", "vue.d.ts")];
  // The single package answers to the same files.
  for (const [name, target] of Object.entries(map))
    if (name.startsWith(`${INTERNAL_SCOPE}/`))
      map[`${packageName}/${name.slice(INTERNAL_SCOPE.length + 1)}`] = target;
  return map;
}

export interface TypecheckInput {
  /** Identifies the solution in the result. */
  key: string;
  runtime: Runtime;
  /** Absolute paths of its `.ts` / `.tsx` files. */
  files: string[];
}

/** Errors by solution key, as `path:line message`; only errors in the solutions' own files. */
export function typecheck(inputs: readonly TypecheckInput[]): Map<string, string[]> {
  const result = new Map<string, string[]>();
  for (const input of inputs) result.set(input.key, []);
  const runtimes = [...new Set(inputs.map((input) => input.runtime))];
  for (const runtime of runtimes) {
    const group = inputs.filter((input) => input.runtime === runtime);
    const rootNames = group.flatMap((input) => input.files);
    if (rootNames.length === 0) continue;
    const options: ts.CompilerOptions = {
      target: ts.ScriptTarget.ES2022,
      module: ts.ModuleKind.ESNext,
      moduleResolution: ts.ModuleResolutionKind.Bundler,
      jsx: ts.JsxEmit.ReactJSX,
      strict: true,
      noEmit: true,
      skipLibCheck: true,
      esModuleInterop: true,
      resolveJsonModule: true,
      lib: ["lib.es2022.d.ts", "lib.dom.d.ts", "lib.dom.iterable.d.ts"],
      types: [],
      allowArbitraryExtensions: true,
      baseUrl: PACKAGES,
      paths: pathMap(runtime),
    };
    const program = ts.createProgram({ rootNames, options });
    for (const input of group)
      for (const file of input.files) {
        const source = program.getSourceFile(file);
        if (!source) continue;
        const diagnostics = [
          ...program.getSyntacticDiagnostics(source),
          ...program.getSemanticDiagnostics(source),
        ];
        for (const diagnostic of diagnostics) {
          if (diagnostic.category !== ts.DiagnosticCategory.Error) continue;
          const start = diagnostic.start ?? 0;
          const line = source.getLineAndCharacterOfPosition(start).line + 1;
          const text = ts.flattenDiagnosticMessageText(diagnostic.messageText, " ");
          result
            .get(input.key)
            ?.push(
              `${file.split(/[\\/]/).slice(-2).join("/")}:${line} TS${diagnostic.code} ${text}`,
            );
        }
      }
  }
  return result;
}
