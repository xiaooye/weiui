import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { SUPPORTED_PROTOCOL_VERSIONS, type Tool } from "@modelcontextprotocol/sdk/types.js";
import { type CreateServerOptions, createServer, SERVER_INSTRUCTIONS } from "./server.js";

/**
 * The server over HTTP, for a host that speaks the Fetch API (`Request` in, `Response` out): a
 * Cloudflare Worker, a Next.js route handler, Deno, Bun. The same `createServer` the `weiui-mcp`
 * command runs on stdio, so the remote endpoint has the same tools, resources and answers.
 *
 * Stateless Streamable HTTP (https://modelcontextprotocol.io/specification/2025-11-25/basic/transports#streamable-http):
 * no session id, a fresh server and transport per request and JSON responses instead of an SSE
 * stream. Every tool is read-only and needs no sign-in, so there is nothing to keep between
 * requests and any origin may call it. With no session there is no stream to open with GET and
 * none to end with DELETE: both answer 405, as the transport section says a server without an
 * SSE stream does.
 */

/** CORS for a public, read-only endpoint: browser-based MCP clients may call it from anywhere. */
export const CORS_HEADERS: Readonly<Record<string, string>> = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "POST, OPTIONS",
  "access-control-allow-headers":
    "content-type, accept, authorization, mcp-protocol-version, mcp-session-id, last-event-id",
  "access-control-expose-headers": "mcp-protocol-version, mcp-session-id",
};

function withCors(response: Response): Response {
  const headers = new Headers(response.headers);
  for (const [name, value] of Object.entries(CORS_HEADERS)) headers.set(name, value);
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

/** Answers one HTTP request to the MCP endpoint. */
export async function handleMcpRequest(
  request: Request,
  options: CreateServerOptions = {},
): Promise<Response> {
  if (request.method === "OPTIONS")
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  if (request.method !== "POST")
    return new Response(null, {
      status: 405,
      headers: { ...CORS_HEADERS, allow: "POST, OPTIONS" },
    });
  const server = createServer(options);
  const transport = new WebStandardStreamableHTTPServerTransport({
    sessionIdGenerator: undefined,
    enableJsonResponse: true,
  });
  await server.connect(transport);
  try {
    return withCors(await transport.handleRequest(request));
  } finally {
    await server.close();
  }
}

/** What a client learns when it connects, read from a live server rather than written down. */
export interface ServerDescription {
  name: string;
  version: string;
  instructions: string;
  /** The capabilities the server declares (`tools`, `resources`, …). */
  capabilities: Record<string, unknown>;
  tools: Tool[];
  /** The protocol versions the SDK the server is built on negotiates. */
  protocolVersions: readonly string[];
}

/**
 * Connects to a server in memory and reads what it declares: its name, capabilities and every
 * tool with its schema. Discovery documents (an MCP Server Card, an in-page tool list) are built
 * from this, so they cannot list a tool the server does not have.
 */
export async function describeServer(
  options: CreateServerOptions = {},
): Promise<ServerDescription> {
  const server = createServer(options);
  const [clientSide, serverSide] = InMemoryTransport.createLinkedPair();
  const client = new Client({ name: "describe", version: "0" });
  await Promise.all([server.connect(serverSide), client.connect(clientSide)]);
  try {
    const info = client.getServerVersion();
    const { tools } = await client.listTools();
    return {
      name: info?.name ?? "",
      version: info?.version ?? "",
      instructions: client.getInstructions() ?? SERVER_INSTRUCTIONS,
      capabilities: { ...(client.getServerCapabilities() ?? {}) },
      tools,
      protocolVersions: SUPPORTED_PROTOCOL_VERSIONS,
    };
  } finally {
    await client.close();
  }
}
