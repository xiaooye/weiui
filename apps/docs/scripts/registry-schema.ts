/**
 * Shared schema for per-component registry JSON + index.
 *
 * Emitted to `apps/docs/public/registry/` at docs build time and served at
 * `https://ui.wei-dev.com/registry/<Name>.json`. Consumers: the @weiui/cli
 * `describe`/`list`/`examples` commands, the @weiui/mcp server tools, and
 * external AI agents that fetch the JSON directly.
 *
 * The types are @weiui/mcp's (`packages/mcp/src/registry-types.ts`), the package that reads the
 * files, so writer and reader cannot describe different shapes.
 */
export type {
  RegistryComponentSchema,
  RegistryExampleSchema,
  RegistryIndex,
  RegistryIndexEntry,
  RegistryPropSchema,
} from "../../../packages/mcp/src/registry-types";
