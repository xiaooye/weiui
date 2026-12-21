import { readFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";
import { packageName } from "@weiui/core/distribution";
import { type BuildOptions, build, type Metafile, type Plugin, version } from "esbuild";
import { compile, compileModule, VERSION as svelteVersion } from "svelte/compiler";
import type { ApiRuntime, RuntimeMatrix } from "../src/lib/api-reference-types";
import { runtimes } from "./runtime-matrix";

const packages = fileURLToPath(new URL("../../../packages/", import.meta.url));
const docs = fileURLToPath(new URL("../", import.meta.url));
const frameworks = ["react", "react/*", "react-dom", "react-dom/*", "vue", "svelte", "svelte/*"];

interface ByteSize {
  bytes: number;
  gzipBytes: number;
}

interface BundleSize extends ByteSize {
  externalImports: string[];
}

interface DirectSize extends ByteSize {
  importPath: string;
  importSource: string;
  moduleCount: number;
  modules: string[];
  externalImports: string[];
  sharedRuntime: ByteSize;
}

interface ComponentSize {
  importPath: string;
  value: string;
  importSource: string;
  bundled: BundleSize;
  direct?: DirectSize;
}

type PublicEntry = { import?: string; svelte?: string; default?: string };

function gzipSize(data: Buffer | Uint8Array): ByteSize {
  return { bytes: data.length, gzipBytes: gzipSync(data).length };
}

function sum(sizes: ByteSize[]) {
  return sizes.reduce(
    (total, size) => ({
      bytes: total.bytes + size.bytes,
      gzipBytes: total.gzipBytes + size.gzipBytes,
    }),
    { bytes: 0, gzipBytes: 0 },
  );
}

function sourceOf(path: string, value: string) {
  return `import { ${value} } from "${path}";\nexport { ${value} };\n`;
}

/** Resolve the consumer-facing specifier through the selected distribution's actual export map. */
function distribution(assembled?: string) {
  const manifests = new Map<string, Record<string, PublicEntry>>();
  function exportedFile(specifier: string) {
    const [runtime, ...rest] = specifier.slice(packageName.length + 1).split("/");
    if (!runtime) throw new Error(`Invalid component import ${specifier}`);
    const dir = assembled ? resolve(assembled) : join(packages, runtime);
    const key = assembled
      ? `./${[runtime, ...rest].join("/")}`
      : rest.length
        ? `./${rest.join("/")}`
        : ".";
    let exports = manifests.get(dir);
    if (!exports) {
      exports = JSON.parse(readFileSync(join(dir, "package.json"), "utf8")).exports;
      if (!exports) throw new Error(`Missing exports in ${dir}`);
      manifests.set(dir, exports);
    }
    const entry = exports[key];
    const path = entry?.import ?? entry?.svelte ?? entry?.default;
    if (!path) throw new Error(`Missing JavaScript export ${specifier}`);
    return resolve(dir, path);
  }
  const plugin: Plugin = {
    name: "public-distribution",
    setup(context) {
      context.onResolve({ filter: /^[^./]/ }, (args) => {
        if (args.path.startsWith(`${packageName}/`)) {
          return context.resolve(exportedFile(args.path), {
            kind: args.kind,
            resolveDir: args.resolveDir,
          });
        }
      });
    },
  };
  return { exportedFile, plugin };
}

/** A barrel is visited by every measurement. Compile its Svelte source just once per file. */
function svelteCompiler(): Plugin {
  const compiled = new Map<string, string>();
  return {
    name: "svelte-client",
    setup(context) {
      context.onLoad({ filter: /\.svelte(?:\.js)?$/ }, (args) => {
        let code = compiled.get(args.path);
        if (code === undefined) {
          const source = readFileSync(args.path, "utf8");
          const filename = args.path;
          code = filename.endsWith(".svelte")
            ? compile(source, { filename, generate: "client", css: "external" }).js.code
            : compileModule(source, { filename, generate: "client" }).js.code;
          compiled.set(filename, code);
        }
        return { contents: code, loader: "js", resolveDir: dirname(args.path) };
      });
    },
  };
}

/** Build one shared module graph and compute the cold static closure of each family entry.
 * Each file has its own gzip stream, as on an HTTP server serving native ES modules. */
async function directGraphs(
  paths: string[],
  exportedFile: (path: string) => string,
): Promise<{
  closures: Map<string, Omit<DirectSize, "importPath" | "importSource">>;
  modules: Record<string, ByteSize & { imports: string[] }>;
}> {
  if (paths.length === 0) return { closures: new Map(), modules: {} };
  const graph = await build({
    absWorkingDir: packages,
    entryPoints: paths.map(exportedFile),
    outdir: "direct-graph",
    bundle: true,
    splitting: true,
    format: "esm",
    treeShaking: false,
    write: false,
    metafile: true,
    logLevel: "silent",
    plugins: [
      {
        name: "direct-externals",
        setup(context) {
          context.onResolve({ filter: /^[^./]/ }, (args) => {
            if (args.kind === "entry-point" || args.path.startsWith("@weiui/")) return;
            return { path: args.path, external: true };
          });
        },
      },
    ],
  });
  const inputs = graph.metafile.inputs;
  const files = new Map(
    Object.entries(inputs).map(([file, input]) => [resolve(packages, file), { file, input }]),
  );
  const sizes = new Map<string, ByteSize>();
  function sizeOf(path: string) {
    let size = sizes.get(path);
    if (!size) {
      size = gzipSize(readFileSync(path));
      sizes.set(path, size);
    }
    return size;
  }

  const moduleId = (file: string) => relative(packages, file).replace(/\\/g, "/");
  const closures = new Map(
    paths.map((path) => {
      const modules = new Set<string>();
      const externalImports = new Set<string>();
      function visit(file: string) {
        if (modules.has(file)) return;
        const node = files.get(file);
        if (!node) throw new Error(`Missing direct module ${file}`);
        modules.add(file);
        for (const dependency of node.input.imports) {
          if (dependency.kind === "dynamic-import") continue;
          if (dependency.external) externalImports.add(dependency.path);
          else visit(resolve(packages, dependency.path));
        }
      }
      visit(exportedFile(path));
      const modulePaths = [...modules];
      return [
        path,
        {
          ...sum(modulePaths.map(sizeOf)),
          moduleCount: modules.size,
          modules: modulePaths.map(moduleId).sort(),
          externalImports: [...externalImports].sort(),
          sharedRuntime: sum(
            modulePaths
              .filter((file) => /[/\\]elements[/\\](?:dist[/\\])?runtime[/\\]/.test(file))
              .map(sizeOf),
          ),
        },
      ];
    }),
  );
  const modules = Object.fromEntries(
    [...sizes.keys()].sort().map((file) => {
      const node = files.get(file);
      if (!node) throw new Error(`Missing direct module ${file}`);
      const imports = node.input.imports
        .filter((dependency) => !dependency.external && dependency.kind !== "dynamic-import")
        .map((dependency) => moduleId(resolve(packages, dependency.path)))
        .sort();
      return [moduleId(file), { ...sizeOf(file), imports }];
    }),
  );
  return { closures, modules };
}

function externals(meta: Metafile) {
  return [
    ...new Set(
      Object.values(meta.outputs).flatMap((output) =>
        output.imports.filter((entry) => entry.external).map((entry) => entry.path),
      ),
    ),
  ].sort();
}

/** Same minified browser ESM and framework externals as check-treeshake.
 * Entries are single exported values (define-family values for Elements). */
export async function componentSizes(matrix: RuntimeMatrix, assembled?: string) {
  const { exportedFile, plugin } = distribution(assembled);
  const options = {
    absWorkingDir: docs,
    bundle: true,
    minify: true,
    format: "esm",
    platform: "browser",
    define: { "process.env.NODE_ENV": '"production"' },
    plugins: [plugin, svelteCompiler()],
    metafile: true,
    write: false,
    logLevel: "silent",
    // In assembled mode these are the installed workspace copies of the consumer's dependencies.
    nodePaths: assembled
      ? [
          join(packages, "react", "node_modules"),
          join(packages, "core", "node_modules"),
          join(docs, "node_modules"),
        ]
      : [],
  } satisfies BuildOptions;
  async function measure(
    importSource: string,
    external: string[],
    resolveDir = docs,
  ): Promise<BundleSize> {
    const result = await build({
      ...options,
      stdin: { contents: importSource, resolveDir, loader: "js" },
      external,
    });
    const output = result.outputFiles[0];
    if (!output) throw new Error(`No JavaScript output for ${importSource}`);
    return { ...gzipSize(output.contents), externalImports: externals(result.metafile) };
  }

  const jobs = Object.entries(matrix).flatMap(([name, entries]) =>
    runtimes.flatMap((runtime) => {
      const entry = entries[runtime];
      return entry && entry.support !== "missing" ? [{ name, runtime, entry }] : [];
    }),
  );
  const { closures: direct, modules: directModules } = await directGraphs(
    [...new Set(jobs.flatMap(({ entry }) => (entry.directPath ? [entry.directPath] : [])))],
    exportedFile,
  );

  const components: Record<string, Partial<Record<ApiRuntime, ComponentSize>>> = {};
  for (const name of Object.keys(matrix)) components[name] = {};
  // Independent measurements keep tree-shaking comparable. Bounded parallelism avoids a large
  // number of simultaneous copies of the React barrel in the esbuild service.
  for (let offset = 0; offset < jobs.length; offset += 4) {
    await Promise.all(
      jobs.slice(offset, offset + 4).map(async ({ name, runtime, entry }) => {
        const importPath = entry.directPath ?? entry.importPath;
        const importSource = sourceOf(importPath, entry.value);
        const directSize = direct.get(importPath);
        const row: ComponentSize = {
          importPath,
          value: entry.value,
          importSource,
          bundled: await measure(importSource, frameworks),
          ...(directSize ? { direct: { importPath, importSource, ...directSize } } : {}),
        };
        // Preserve component and runtime order independently of completion order.
        return { name, runtime, row };
      }),
    ).then((rows) => {
      for (const { name, runtime, row } of rows) {
        const component = components[name];
        if (component) component[runtime] = row;
      }
    });
  }

  // Full namespace exports provide a reproducible upper-bound reference for common framework
  // runtime code excluded above. Elements has no external framework; its shared runtime lives
  // in the family dependency graph (reported separately in each direct closure).
  const commonImports = {
    react:
      'export * as react from "react";\nexport * as reactDOM from "react-dom";\nexport * as client from "react-dom/client";\nexport * as jsx from "react/jsx-runtime";\n',
    vue: 'export * as vue from "vue";\n',
    svelte:
      'export * as svelte from "svelte";\nexport * as client from "svelte/internal/client";\nexport * as attachments from "svelte/attachments";\nimport "svelte/internal/disclose-version";\nimport "svelte/internal/init-operations";\n',
  };
  const commonRuntime = Object.fromEntries(
    await Promise.all(
      Object.entries(commonImports).map(async ([runtime, importSource]) => [
        runtime,
        { importSource, bundled: await measure(importSource, []) },
      ]),
    ),
  );
  const elementRuntime = dirname(exportedFile(`${packageName}/elements`));
  const elementSource = ["element", "render", "patch", "visual"]
    .map((file) => `export * as ${file} from "./runtime/${file}.js";`)
    .join("\n");
  commonRuntime.elements = {
    importSource: elementSource,
    bundled: await measure(elementSource, frameworks, elementRuntime),
  };

  return {
    methodology: {
      distribution: assembled ? "assembled" : "workspace-dist",
      bundler: { name: "esbuild", version },
      svelteCompiler: svelteVersion,
      unit: "bytes",
      gzip: "Node zlib gzip (default compression), one stream per bundle or per direct network module",
      bundled:
        "Single exported value, minified browser ESM, NODE_ENV=production; dependencies bundled except configured framework externals",
      direct:
        "Cold static ESM dependency closure of the Elements family import; each original module counted once, including re-exports; dynamic imports and external packages excluded",
      sharedRuntime: "Direct Elements modules in elements/runtime, included in the direct total",
      commonRuntime:
        "Standalone minified namespace-export reference for each framework (Elements: private element/render/patch/visual modules resolved relative to its runtime entry directory); no addition or subtraction applied to component totals",
      external: frameworks,
    },
    components,
    commonRuntime,
    directModules,
  };
}
