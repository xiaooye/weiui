// Builds the fixture apps against an installed consumer project (scripts/lib/assembled.mjs) the way
// a consumer's bundler does: esbuild resolves `@wx-dev/ui/...` through the package's `exports`,
// compiles `.vue` and `.svelte` files with the framework's own compiler, and drops CSS imports for
// the server (a framework's server build does the same).
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { basename, dirname, join } from "node:path";
import { pathToFileURL } from "node:url";

/** The consumer's own copies of esbuild and the framework compilers. */
export async function tools(project) {
  const require = createRequire(join(project.dir, "package.json"));
  // A CommonJS build (`svelte/compiler`, `vue/compiler-sfc`) comes as `default`; merge both.
  const load = async (id) => {
    const module = await import(pathToFileURL(require.resolve(id)).href);
    return { ...module.default, ...module };
  };
  return {
    esbuild: require("esbuild"),
    load,
    resolve: (id) => require.resolve(id),
  };
}

const FRAMEWORK = /^(?:react|react-dom|vue|svelte|@vue\/[^/]+)(?:\/.*)?$/;

function frameworkCompilers(load, { server }) {
  return {
    name: "frameworks",
    setup(build) {
      build.onResolve({ filter: FRAMEWORK }, (args) => ({ path: args.path, external: true }));
      if (server)
        build.onResolve({ filter: /\.css$|\/css$/ }, (args) => ({
          path: args.path,
          namespace: "no-css",
        }));
      build.onLoad({ filter: /.*/, namespace: "no-css" }, () => ({ contents: "", loader: "js" }));
      build.onLoad({ filter: /\.vue$/ }, async (args) => {
        const sfc = await load("vue/compiler-sfc");
        const { descriptor, errors } = sfc.parse(readFileSync(args.path, "utf8"), {
          filename: args.path,
        });
        if (errors.length) throw errors[0];
        const script = sfc.compileScript(descriptor, {
          id: basename(args.path),
          inlineTemplate: true,
          templateOptions: { ssr: server, compilerOptions: { mode: "module" } },
        });
        return { contents: script.content, loader: "ts", resolveDir: join(args.path, "..") };
      });
      build.onLoad({ filter: /\.svelte(?:\.js)?$/ }, async (args) => {
        const compiler = await load("svelte/compiler");
        const source = readFileSync(args.path, "utf8");
        const generate = server ? "server" : "client";
        const result = args.path.endsWith(".svelte")
          ? compiler.compile(source, { filename: args.path, generate, css: "external" })
          : compiler.compileModule(source, { filename: args.path, generate });
        return { contents: result.js.code, loader: "js", resolveDir: join(args.path, "..") };
      });
    },
  };
}

/**
 * Bundles `entry` (a file in the consumer project) with esbuild. `server`: a Node build whose
 * framework imports stay external (so the consumer's single copy is used); otherwise a minified
 * browser build. Returns the output path and the metafile.
 */
export async function bundle(project, entry, { server, outfile, external = [] }) {
  const { esbuild, load } = await tools(project);
  const result = await esbuild.build({
    entryPoints: [entry],
    outfile,
    bundle: true,
    format: "esm",
    platform: server ? "node" : "browser",
    target: "es2022",
    minify: !server,
    jsx: "automatic",
    metafile: true,
    // Written below, by Node: Windows may let this process write a folder and not esbuild's own.
    write: false,
    logLevel: "silent",
    absWorkingDir: project.dir,
    loader: { ".css": "empty" },
    external,
    plugins: [frameworkCompilers(load, { server })],
  });
  for (const { path, contents } of result.outputFiles) {
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, contents);
  }
  return { outfile, metafile: result.metafile };
}

/** A fixture source with the internal unit names a reader writes turned into the public ones. */
export async function placeFixture(project, from, to, publicText) {
  writeFileSync(join(project.dir, to), publicText(readFileSync(from, "utf8")));
  return join(project.dir, to);
}
