import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const core = (path: string) => fileURLToPath(new URL(`../core/src/${path}`, import.meta.url));

export default defineConfig({
  // Core is read from its source: a change there shows in these tests with no build in between.
  resolve: {
    alias: [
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
    include: ["src/**/*.test.ts"],
    environment: "jsdom",
    setupFiles: ["./src/__tests__/setup.ts"],
    // A scenario that types a date key by key takes 2 to 3.5 s here on a free machine (each key
    // re-renders the calendar in jsdom); beside the other packages' runs it passed 5 s. The cost
    // itself is on the list in SUBAGENT-PLAN.md (G: per-file timings).
    testTimeout: 20_000,
  },
});
