import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const core = (path: string) => fileURLToPath(new URL(`../core/src/${path}`, import.meta.url));

export default defineConfig({
  // Core is read from its source: a change there shows in these tests with no build in between.
  resolve: {
    alias: [
      { find: "@weiui/core/internal/notice", replacement: core("notice.ts") },
      { find: /^@weiui\/core$/, replacement: core("index.ts") },
      { find: /^@weiui\/core\/controllers$/, replacement: core("controllers.ts") },
      { find: /^@weiui\/core\/ai$/, replacement: core("ai/index.ts") },
      { find: /^@weiui\/core\/dom$/, replacement: core("dom.ts") },
      { find: /^@weiui\/core\/inspect$/, replacement: core("inspect.ts") },
      { find: /^@weiui\/core\/spec$/, replacement: core("spec/index.ts") },
      // The behavior scenarios every runtime runs: a private workspace package, read from source.
      {
        find: /^@weiui\/scenarios$/,
        replacement: fileURLToPath(new URL("../scenarios/src/index.ts", import.meta.url)),
      },
    ],
  },
  test: {
    // Worker threads, not forked processes: measured 10–35 % faster here on 2026-12-19 (two runs
    // each, every test passing; docs/design/pipeline.md, "The test runs").
    pool: "threads",
    include: ["src/**/*.test.ts"],
    environment: "jsdom",
    setupFiles: ["./src/__tests__/setup.ts"],
  },
});
