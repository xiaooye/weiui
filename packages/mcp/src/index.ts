/**
 * The MCP server as a library: `createServer()` for a transport of your own, `run()` for stdio.
 * The `weiui-mcp` command (`./bin.ts`) is `run()`; importing this module starts nothing.
 */
export { type CreateServerOptions, createServer, run, SERVER_INSTRUCTIONS } from "./server.js";
export type { TokenTable } from "./tokens.js";
