import { defineConfig, type Options } from "tsup";

const common: Options = {
  format: ["esm"],
  target: "node20",

  minify: "terser",
  minifySyntax: true,
  terserOptions: { module: true, compress: { passes: 3 } },
};
const tools = [
  "src/index.ts",
  "src/bin.ts",
  "src/tools/list-components.ts",
  "src/tools/get-component.ts",
  "src/tools/search-components.ts",
  "src/tools/get-example.ts",
  "src/tools/get-diagnostic.ts",
  "src/tools/get-migration.ts",
  "src/tools/get-tokens.ts",
  "src/registry-loader.ts",
  "src/lint.ts",
  "src/docs-build.ts",
  "src/diagnostics-table.ts",
  "src/migration/index.ts",
  "src/component-facts.ts",
];
const usage = "src/tools/check-usage.ts";
// The usage tool is also consumed on its own. Keep its rule and reader modules together
// for compression. Only the requested template compiler loads when the tool is called.
export default defineConfig([
  {
    ...common,
    entry: tools,
    dts: { entry: [...tools, usage] },
    external: ["./tools/check-usage.js"],
  },
  { ...common, entry: { "tools/check-usage": usage }, splitting: false },
]);
