/*
 * Builds the fixture pages (`pages/*.html`, one per runtime) into `dist/`. The runtimes, Core and
 * the scenarios are read from source, as their own tests read them: a change shows here with no
 * package build in between. WeiUI's CSS and tokens come from their built packages, as a consumer
 * gets them (`pnpm build` first).
 */
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { compile, compileModule } from "svelte/compiler";
import { defineConfig, type Plugin } from "vite";

const here = (path: string) => fileURLToPath(new URL(path, import.meta.url));
const core = (path: string) => here(`../core/src/${path}`);
const require = createRequire(import.meta.url);

/**
 * The Svelte compiler, as a Vite plugin of a few lines (no `@sveltejs/vite-plugin-svelte` is
 * installed), as Svelte's own test config has it: a component is compiled for the browser; a
 * `.svelte.ts` module (runes outside a component) reaches it after Vite has stripped its types.
 */
function svelte(): Plugin {
  return {
    name: "weiui:svelte",
    transform(code, id) {
      const filename = id.split("?")[0] ?? id;
      if (filename.endsWith(".svelte")) {
        const { js } = compile(code, { filename, generate: "client", dev: true });
        return { code: js.code, map: js.map };
      }
      if (/\.svelte\.[jt]s$/.test(filename)) {
        const { js } = compileModule(code, { filename, generate: "client", dev: true });
        return { code: js.code, map: js.map };
      }
      return undefined;
    },
  };
}

export default defineConfig({
  root: here("pages"),
  base: "./",
  mode: "development",
  plugins: [svelte()],
  resolve: {
    alias: [
      { find: "@weiui/core/internal/notice", replacement: core("notice.ts") },
      { find: /^@weiui\/core$/, replacement: core("index.ts") },
      { find: /^@weiui\/core\/ai$/, replacement: core("ai/index.ts") },
      { find: /^@weiui\/core\/spec$/, replacement: core("spec/index.ts") },
      { find: /^@weiui\/core\/(anatomy|controllers|dom|registry)$/, replacement: core("$1.ts") },
      // Vue's fixtures are templates compiled in the page, as Vue's full build does.
      { find: /^vue$/, replacement: require.resolve("vue/dist/vue.esm-bundler.js") },
    ],
    dedupe: ["react", "react-dom", "vue", "svelte"],
  },
  define: {
    __WUI_LINUX__: JSON.stringify(process.platform === "linux"),
    __VUE_OPTIONS_API__: "true",
    __VUE_PROD_DEVTOOLS__: "false",
    __VUE_PROD_HYDRATION_MISMATCH_DETAILS__: "true",
  },
  esbuild: { jsx: "automatic" },
  logLevel: "warn",
  build: {
    outDir: here("dist"),
    emptyOutDir: true,
    target: "es2022",
    minify: false,
    sourcemap: true,
    reportCompressedSize: false,
    rollupOptions: {
      // React's components open with "use client", which means nothing to a page bundle.
      onwarn(warning, warn) {
        if (warning.code === "MODULE_LEVEL_DIRECTIVE" || warning.code === "SOURCEMAP_ERROR") return;
        warn(warning);
      },
      input: {
        react: here("pages/react.html"),
        vue: here("pages/vue.html"),
        svelte: here("pages/svelte.html"),
        elements: here("pages/elements.html"),
      },
    },
  },
});
