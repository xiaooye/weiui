import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

/*
 * Core and React are read from their built `dist`, as a consumer gets them. Until the workspace
 * links this package (lockfile importer), React, the testing library and Ajv are resolved from
 * where packages/react and the store already have them, so one React instance serves both the
 * components and these tests.
 */
const here = (path: string) => fileURLToPath(new URL(path, import.meta.url));
const fromReact = createRequire(here("../react/package.json"));
const ajvRoot = here("../../node_modules/.pnpm/ajv@8.18.0/node_modules/ajv/package.json");
const fromAjv = createRequire(ajvRoot);

const exact = (name: string, path: string) => ({
  find: new RegExp(`^${name.replace(/[/.]/g, "\\$&")}$`),
  replacement: path,
});

export default defineConfig({
  resolve: {
    alias: [
      exact("@weiui/core", here("../core/dist/index.js")),
      exact("@weiui/core/ai", here("../core/dist/ai/index.js")),
      exact("@weiui/core/registry", here("../core/dist/registry.js")),
      exact("@weiui/core/spec", here("../core/dist/spec/index.js")),
      exact("@weiui/react", here("../react/dist/index.js")),
      exact("@weiui/react/ai", here("../react/dist/ai-entry.js")),
      exact("react", fromReact.resolve("react")),
      exact("react/jsx-runtime", fromReact.resolve("react/jsx-runtime")),
      exact("react/jsx-dev-runtime", fromReact.resolve("react/jsx-dev-runtime")),
      exact("react-dom", fromReact.resolve("react-dom")),
      exact("react-dom/client", fromReact.resolve("react-dom/client")),
      exact("react-dom/server", fromReact.resolve("react-dom/server")),
      exact("@testing-library/react", fromReact.resolve("@testing-library/react")),
      exact("ajv/dist/2020", fromAjv.resolve("ajv/dist/2020")),
    ],
  },
  test: {
    include: ["src/**/*.test.{ts,tsx}"],
    environment: "node",
  },
});
