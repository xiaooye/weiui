import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { CORS_HEADERS, describeServer, handleMcpRequest } from "../http.js";

const registryDir = join(process.cwd(), "..", "..", "apps", "docs", "public", "registry");

/** One JSON-RPC call over the HTTP handler, the way a remote client sends it. */
async function rpc(method: string, params: Record<string, unknown> = {}) {
  const response = await handleMcpRequest(
    new Request("https://example.test/mcp", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        accept: "application/json, text/event-stream",
        "mcp-protocol-version": "2025-06-18",
      },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
    }),
    { registryDir },
  );
  return { response, body: (await response.json()) as { result?: Record<string, unknown> } };
}

describe("handleMcpRequest", () => {
  it("initializes without a session and answers with JSON and open CORS", async () => {
    const { response, body } = await rpc("initialize", {
      protocolVersion: "2025-06-18",
      capabilities: {},
      clientInfo: { name: "test", version: "0" },
    });
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toMatch(/application\/json/);
    expect(response.headers.get("mcp-session-id")).toBeNull();
    expect(response.headers.get("access-control-allow-origin")).toBe("*");
    expect((body.result?.serverInfo as { name?: string } | undefined)?.name).toMatch(/ui-mcp$/);
  });

  it("serves the same tools and answers as the stdio server", async () => {
    const { body } = await rpc("tools/list");
    const names = ((body.result?.tools ?? []) as Array<{ name: string }>).map((tool) => tool.name);
    expect(names).toContain("search_components");
    const call = await rpc("tools/call", {
      name: "search_components",
      arguments: { query: "modal" },
    });
    const content = call.body.result?.content as Array<{ text: string }>;
    expect(content[0]?.text).toMatch(/Dialog/);
  });

  it("answers a preflight with the CORS headers and no body", async () => {
    const response = await handleMcpRequest(
      new Request("https://example.test/mcp", { method: "OPTIONS" }),
    );
    expect(response.status).toBe(204);
    for (const [name, value] of Object.entries(CORS_HEADERS))
      expect(response.headers.get(name)).toBe(value);
  });

  it("answers GET and DELETE with 405: no session, so no stream to open or end", async () => {
    for (const method of ["GET", "DELETE"]) {
      const response = await handleMcpRequest(
        new Request("https://example.test/mcp", {
          method,
          headers: { accept: "text/event-stream" },
        }),
      );
      expect(response.status).toBe(405);
      expect(response.headers.get("allow")).toBe("POST, OPTIONS");
      expect(response.headers.get("access-control-allow-origin")).toBe("*");
    }
  });

  it("reads the data from the loaders it is given instead of the file system", async () => {
    const response = await handleMcpRequest(
      new Request("https://example.test/mcp", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          accept: "application/json, text/event-stream",
        },
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: 1,
          method: "tools/call",
          params: { name: "get_tokens", arguments: { group: "color" } },
        }),
      }),
      { loadTokens: async () => ({ "color.only-one": "red" }) },
    );
    const body = (await response.json()) as { result: { content: Array<{ text: string }> } };
    expect(body.result.content[0]?.text).toContain("--wui-color-only-one");
  });
});

describe("describeServer", () => {
  it("reads the name, capabilities, tools and protocol versions from a live server", async () => {
    const description = await describeServer({ registryDir });
    expect(description.name).toMatch(/ui-mcp$/);
    expect(description.capabilities.tools).toBeDefined();
    expect(description.tools.length).toBeGreaterThan(5);
    for (const tool of description.tools) expect(tool.inputSchema.type).toBe("object");
    expect(description.protocolVersions.length).toBeGreaterThan(0);
  });
});
