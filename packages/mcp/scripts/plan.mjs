// Local development only. The packaged design server never acquires repository access.
import { existsSync, lstatSync, realpathSync } from "node:fs";
import { isAbsolute, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";

const root = realpathSync(fileURLToPath(new URL("../../../", import.meta.url)));
const provided = process.argv[2] === "--worktree" && process.argv[3];
// The checkout is selected by the process owner, never by the model or an MCP client.
const enabled = Boolean(
  provided &&
    existsSync(provided) &&
    realpathSync(provided) === root &&
    existsSync(join(root, ".git")),
);
const missing =
  "No WeiUI worktree configured. Launch this checkout's packages/mcp/scripts/plan.mjs with --worktree and its repository root.";
const server = new McpServer(
  { name: "weiui-checks", version: "1.0.0" },
  {
    instructions: enabled
      ? "Use plan_checks to inspect affected checks before editing. This server runs no checks."
      : missing,
  },
);

function repositoryPath(value) {
  const file = value.replaceAll("\\", "/");
  const parts = file.split("/");
  if (
    file.includes(":") ||
    /\p{Cc}/u.test(file) ||
    file.startsWith("-") ||
    parts.some(
      (part) =>
        !part ||
        part === "." ||
        part === ".." ||
        /[ .]$/.test(part) ||
        /^(?:node_modules|\.git)$/i.test(part),
    )
  )
    throw Error("Expected a repository-relative source path.");
  // Deleted files are valid. Reject symlinks and junctions even in a missing file's parent.
  let at = root;
  for (const part of parts) {
    at = resolve(at, part);
    const rel = relative(root, at);
    if (
      !rel ||
      rel === ".." ||
      rel.startsWith(`..${sep}`) ||
      isAbsolute(rel) ||
      lstatSync(at, { throwIfNoEntry: false })?.isSymbolicLink()
    )
      throw Error("The path must stay inside this checkout without symlinks.");
  }
  return file;
}

server.registerTool(
  "plan_checks",
  {
    description:
      "Show affected checks, package scope and reasons for repository-relative files. No commands, cache writes or browser discovery.",
    inputSchema: { files: z.array(z.string().min(1).max(512)).min(1).max(100) },
    annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  },
  async ({ files }) => {
    const message = (text, isError = false) => ({ content: [{ type: "text", text }], isError });
    if (!enabled) return message(missing, true);
    let paths;
    try {
      paths = files.map(repositoryPath);
    } catch {
      return message(
        "Expected repository-relative paths within this checkout, without symlinks.",
        true,
      );
    }
    try {
      const { filePlan } = await import("../../../scripts/check-changed.mjs");
      const {
        changed,
        ignored,
        global,
        dependencies,
        everything,
        steps,
        browserRelevant,
        docsE2e,
      } = filePlan(paths);
      return message(
        JSON.stringify({
          changed,
          ignored,
          global,
          everything,
          dependencies,
          browserRelevant,
          docsE2e: docsE2e.planned,
          steps: steps
            .filter((step) => step.run)
            .map(({ name, packages, whole, reasons }) => ({
              name,
              packages: packages?.map((p) => p.name),
              whole,
              reasons,
            })),
        }),
      );
    } catch {
      return message("Planning failed. Inspect the local CLI output in this checkout.", true);
    }
  },
);
await server.connect(new StdioServerTransport());
