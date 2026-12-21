import { defineConfig } from "vitest/config";

// The driver's own tests: it dispatches DOM events, so it runs in a DOM.
export default defineConfig({
  test: {
    include: ["src/**/*.test.ts"],
    environment: "jsdom",
  },
});
