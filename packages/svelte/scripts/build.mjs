// The package as Svelte libraries ship: the components as `.svelte` sources (TypeScript in their
// scripts, which the consumer's Svelte compiles), the modules beside them compiled to JavaScript
// with their declarations. No `svelte-package` is installed; this does what it would.
//
//   node scripts/build.mjs
import { cpSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const src = join(root, "src");
const dist = join(root, "dist");

/** Every file under `dir` that is shipped: tests stay behind. */
function shipped(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.name === "__tests__" || /\.test\.ts$/.test(entry.name)) return [];
    return entry.isDirectory() ? shipped(path) : [path];
  });
}

rmSync(dist, { recursive: true, force: true });
mkdirSync(dist, { recursive: true });
const files = shipped(src);

// The modules: JavaScript and declarations, their `.ts` imports rewritten to `.js`.
const program = ts.createProgram(
  files.filter((file) => file.endsWith(".ts")),
  {
    target: ts.ScriptTarget.ES2022,
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    lib: ["lib.es2022.d.ts", "lib.dom.d.ts", "lib.dom.iterable.d.ts"],
    types: ["svelte"],
    strict: true,
    skipLibCheck: true,
    isolatedModules: true,
    declaration: true,
    rewriteRelativeImportExtensions: true,
    rootDir: src,
    outDir: dist,
  },
);
const emitted = program.emit();
const problems = [...ts.getPreEmitDiagnostics(program), ...emitted.diagnostics];
if (problems.length > 0) {
  console.error(
    ts.formatDiagnosticsWithColorAndContext(problems, {
      getCanonicalFileName: (name) => name,
      getCurrentDirectory: () => root,
      getNewLine: () => "\n",
    }),
  );
  process.exit(1);
}

/** A file's relative `.ts` imports, pointed at the compiled `.js`. */
const toJs = (source) => source.replace(/(from\s+["']\.{1,2}\/[^"']+)\.ts(["'])/g, "$1.js$2");

// Declarations keep the specifiers as written: point them at the compiled modules too.
for (const file of shipped(dist).filter((each) => each.endsWith(".d.ts")))
  writeFileSync(file, toJs(readFileSync(file, "utf8")));

// The components: as written, but importing the compiled modules.
for (const file of files.filter((each) => each.endsWith(".svelte"))) {
  const target = join(dist, relative(src, file));
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, toJs(readFileSync(file, "utf8")));
}

// Anything else shipped as is.
for (const file of files.filter((each) => !/\.(ts|svelte)$/.test(each)))
  cpSync(file, join(dist, relative(src, file)));

console.log(`@weiui/svelte built: ${files.length} files`);
