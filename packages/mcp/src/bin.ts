#!/usr/bin/env node
// The `weiui-mcp` command: the server on stdio. Importing the package does not start it.
import { mcpPackageName } from "./package-name.js";
import { run } from "./server.js";

run().catch((err) => {
  console.error(`[${mcpPackageName}] fatal:`, err);
  process.exit(1);
});
