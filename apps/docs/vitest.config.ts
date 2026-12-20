import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  test: {
    // Registry and example workers each start a TypeScript program. Leave CPU for
    // the jsdom interactions and the other package sharing Turbo's test slot.
    maxWorkers: "25%",
    projects: [
      {
        extends: true,
        test: {
          name: "scripts",
          include: ["scripts/**/__tests__/**/*.test.ts"],
          environment: "node",
          // These tests run the real build scripts (ts-morph over every component): seconds of CPU
          // each, more while the other packages' suites run beside them.
          testTimeout: 30_000,
          // beforeAll builds (registry, API reference) take seconds alone and more beside other suites.
          hookTimeout: 120_000,
        },
      },
      {
        extends: true,
        test: {
          name: "components",
          include: ["src/**/__tests__/**/*.test.{ts,tsx}"],
          environment: "jsdom",
          setupFiles: ["./src/test-setup.ts"],
        },
      },
    ],
  },
});
