import { defineConfig } from "vitest/config";

// Core's tests are plain logic and run in Node; a file that needs a page says so in its first line
// (`// @vitest-environment jsdom`), and scripts/__tests__/test-environments.test.mjs keeps every
// other file free of DOM globals.
export default defineConfig({
  test: {
    environment: "node",
    // Worker threads, not forked processes: measured 10–35 % faster here on 2026-12-19 (two runs
    // each, every test passing; docs/design/pipeline.md, "The test runs").
    pool: "threads",
  },
});
