#!/usr/bin/env node
import { mcpPackageName } from "./package-name.js";
import { run } from "./server.js";

run().catch((err) => {
  console.error(`[${mcpPackageName}] fatal:`, err);
  process.exit(1);
});
