// What the package's two entries cost a browser bundle, measured rather than estimated: each entry
// bundled from source with the workspace's esbuild (the one vitest's Vite runs), minified, for the
// browser, then gzipped. React and the WeiUI packages a host already has (`@weiui/react`,
// `@weiui/core`) stay external, so the number is this package's own code; the core entry is also
// measured with the parts of `@weiui/core` it imports bundled in (the link check). The renderer is
// measured twice: on its own (what it adds to an app that has the core entry: the modules they
// share are bundled once), and with the core modules it uses.
//
//   node scripts/measure-size.mjs
import { realpathSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";

const here = dirname(fileURLToPath(import.meta.url));
const pkg = join(here, "..");
const root = join(pkg, "..", "..");
const fromVitest = createRequire(realpathSync(join(root, "node_modules/vitest/package.json")));
const esbuild = createRequire(fromVitest.resolve("vite"))("esbuild");

const ENTRIES = {
  "@weiui/genui (core entry)": ["src/index.ts", false, false],
  "@weiui/genui (core entry, with the @weiui/core it uses)": ["src/index.ts", true, false],
  "@weiui/genui/react (renderer, beyond the core entry)": ["src/react/index.ts", false, true],
  "@weiui/genui/react (renderer, with the core modules it uses)": [
    "src/react/index.ts",
    false,
    false,
  ],
};

/** Leaves the package's core modules out of the renderer's bundle: they are the core entry's. */
const shared = {
  name: "shared-core",
  setup(build) {
    build.onResolve({ filter: /^\.\.\// }, (args) =>
      args.importer.includes(`${join("src", "react")}`)
        ? { path: args.path, external: true }
        : undefined,
    );
  },
};

const kB = (bytes) => `${(bytes / 1024).toFixed(1)} KB`;
console.log(`esbuild ${esbuild.version}, minified, browser, ESM; gzip level 9`);
for (const [label, [entry, withCore, alone]] of Object.entries(ENTRIES)) {
  const result = await esbuild.build({
    entryPoints: [join(pkg, entry)],
    bundle: true,
    minify: true,
    format: "esm",
    platform: "browser",
    target: "es2022",
    jsx: "automatic",
    define: { "process.env.NODE_ENV": '"production"' },
    external: [
      "react",
      "react/*",
      "react-dom",
      "react-dom/*",
      "@weiui/react",
      "@weiui/react/*",
    ].concat(withCore ? [] : ["@weiui/core", "@weiui/core/*"]),
    alias: withCore ? { "@weiui/core/ai": join(root, "packages/core/dist/ai/index.js") } : {},
    plugins: alone ? [shared] : [],
    write: false,
    logLevel: "silent",
  });
  const code = result.outputFiles[0].contents;
  const gzip = gzipSync(code, { level: 9 }).length;
  console.log(`${label}: ${kB(code.length)} minified, ${kB(gzip)} gzipped`);
}
