import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  // Core is read from its source: a change there shows in these tests with no build in between.
  resolve: {
    alias: [
      {
        find: /^@weiui\/core$/,
        replacement: fileURLToPath(new URL("../core/src/index.ts", import.meta.url)),
      },
      {
        find: /^@weiui\/core\/ai$/,
        replacement: fileURLToPath(new URL("../core/src/ai/index.ts", import.meta.url)),
      },
      {
        find: /^@weiui\/core\/environment$/,
        replacement: fileURLToPath(new URL("../core/src/environment.ts", import.meta.url)),
      },
      {
        find: /^@weiui\/core\/locales\/(.+)$/,
        replacement: fileURLToPath(new URL("../core/src/locales/$1.ts", import.meta.url)),
      },
      {
        find: /^@weiui\/core\/spec$/,
        replacement: fileURLToPath(new URL("../core/src/spec/index.ts", import.meta.url)),
      },
      // The behavior scenarios every runtime runs: a private workspace package, read from source.
      {
        find: /^@weiui\/scenarios$/,
        replacement: fileURLToPath(new URL("../scenarios/src/index.ts", import.meta.url)),
      },
    ],
  },
  test: {
    include: ["src/**/*.test.{ts,tsx}"],
    environment: "jsdom",
    setupFiles: ["./src/test-setup.ts"],
    // Worker threads, not forked processes: measured 10–35 % faster here on 2026-12-19 (two runs
    // each, every test passing; docs/design/pipeline.md, "The test runs").
    pool: "threads",
  },
});
