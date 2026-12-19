import { fileURLToPath } from "node:url";
import { compile, compileModule } from "svelte/compiler";
import { defineConfig, type ViteUserConfig } from "vitest/config";

type Plugin = Extract<NonNullable<ViteUserConfig["plugins"]>[number], { name: string }>;

/**
 * The Svelte compiler, as a Vite plugin of a few lines: no `@sveltejs/vite-plugin-svelte` is
 * installed. A component is compiled for the browser, or for the server in an SSR environment; a
 * `.svelte.ts` module (runes outside a component) reaches it after Vite has stripped its types.
 */
function svelte(): Plugin {
  return {
    name: "weiui:svelte",
    transform(code, id, options) {
      const filename = id.split("?")[0] ?? id;
      const generate = options?.ssr ? "server" : "client";
      if (filename.endsWith(".svelte")) {
        const { js } = compile(code, { filename, generate, dev: true });
        return { code: js.code, map: js.map };
      }
      if (/\.svelte\.[jt]s$/.test(filename)) {
        const { js } = compileModule(code, { filename, generate, dev: true });
        return { code: js.code, map: js.map };
      }
      return undefined;
    },
  };
}

const source = (path: string) => fileURLToPath(new URL(path, import.meta.url));

export default defineConfig({
  plugins: [svelte()],
  // Core and the scenarios are read from source: a change there shows here with no build between.
  resolve: {
    alias: [
      { find: /^@weiui\/core$/, replacement: source("../core/src/index.ts") },
      { find: /^@weiui\/core\/ai$/, replacement: source("../core/src/ai/index.ts") },
      { find: /^@weiui\/core\/environment$/, replacement: source("../core/src/environment.ts") },
      { find: /^@weiui\/core\/spec$/, replacement: source("../core/src/spec/index.ts") },
      { find: /^@weiui\/scenarios$/, replacement: source("../scenarios/src/index.ts") },
    ],
  },
  test: {
    // Worker threads, not forked processes: measured 10–35 % faster here on 2026-12-19 (two runs
    // each, every test passing; docs/design/pipeline.md, "The test runs").
    pool: "threads",
    // Every transformed module (each compiled component) is kept on disk
    // (`node_modules/.experimental-vitest-cache`), keyed by its source, this config file and the
    // lockfile: a second run compiles nothing it compiled before. Measured on 2026-12-19, three
    // runs each, alternated: 21–29 s with the cache against 31–44 s without.
    experimental: { fsModuleCache: true },
    // The first test of a file pays for compiling the components it mounts (the plugin above
    // compiles on demand, with no cache between files). On a machine that is also running other
    // packages' tests that alone can take more than the default 5 seconds; the run as a whole is
    // still bounded from outside by scripts/vitest-guard.mjs.
    testTimeout: 20_000,
    projects: [
      {
        extends: true,
        // In the browser, Svelte is its client runtime: resolved by Vite with the browser
        // condition, not left to Node, which would pick the server's.
        resolve: { conditions: ["browser"] },
        test: {
          name: "dom",
          environment: "jsdom",
          include: ["src/**/*.test.ts"],
          exclude: ["src/**/*.ssr.test.ts"],
          server: { deps: { inline: [/svelte/] } },
          // Every behavior fixture rendered for the server, in plain Node, before the tests:
          // `hydration/hydration.test.ts` hydrates what it sent.
          globalSetup: ["./src/__tests__/hydration/server-render.ts"],
        },
      },
      {
        extends: true,
        test: { name: "ssr", environment: "node", include: ["src/**/*.ssr.test.ts"] },
      },
    ],
  },
});
