import { readPublicJson } from "../../lib/public-asset";
import type { SearchEntry } from "../../lib/search-index";
import { siteConfig } from "../../lib/site-config";
import { searchMarkdown } from "../../lib/site-search";

const headers = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "POST, OPTIONS",
  "access-control-allow-headers": "Content-Type, A2A-Version",
  "cache-control": "no-store",
};

export function OPTIONS() {
  return new Response(null, { status: 204, headers });
}

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

// Cap the actual byte stream, including requests sent without Content-Length.
async function readEnvelope(request: Request): Promise<unknown> {
  const reader = request.body?.getReader();
  if (!reader) return null;
  const bytes = new Uint8Array(16 * 1024);
  let size = 0;
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    if (size + value.length > bytes.length) {
      await reader.cancel();
      throw new RangeError("Request too large");
    }
    bytes.set(value, size);
    size += value.length;
  }
  return JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes.subarray(0, size)));
}

/** A2A 1.0 SendMessage returns a direct reply. No task queue, sessions or external calls. */
export async function POST(request: Request) {
  let id: string | number | null = null;
  const error = (code: number, message: string, status = 200) =>
    Response.json({ jsonrpc: "2.0", id, error: { code, message } }, { status, headers });
  if (
    request.headers.get("content-type")?.split(";")[0]?.trim().toLowerCase() !== "application/json"
  )
    return error(-32600, "Use application/json", 415);

  let rpc: unknown;
  try {
    rpc = await readEnvelope(request);
  } catch (cause) {
    return cause instanceof RangeError
      ? error(-32600, "Request exceeds 16 KiB", 413)
      : error(-32700, "Parse error");
  }
  if (
    !record(rpc) ||
    rpc.jsonrpc !== "2.0" ||
    typeof rpc.method !== "string" ||
    (typeof rpc.id !== "string" && typeof rpc.id !== "number")
  )
    return error(-32600, "Invalid Request");
  id = rpc.id;
  const version =
    request.headers.get("A2A-Version") ?? new URL(request.url).searchParams.get("A2A-Version");
  if (version !== null && version !== "1.0") return error(-32009, "Supported A2A version is 1.0");
  if (rpc.method !== "SendMessage") return error(-32601, "Method not found");
  const params = rpc.params;
  if (!record(params) || !record(params.message)) return error(-32602, "Missing message");
  const { messageId, role, parts, contextId, taskId } = params.message;
  if (
    typeof messageId !== "string" ||
    !messageId.trim() ||
    role !== "ROLE_USER" ||
    (contextId !== undefined && (typeof contextId !== "string" || !contextId.trim())) ||
    !Array.isArray(parts) ||
    !parts.length
  )
    return error(-32602, "Expected messageId, ROLE_USER and text parts");
  if (taskId !== undefined) return error(-32001, "Task not found");
  if (record(params.configuration) && params.configuration.pushNotificationConfig)
    return error(-32003, "Push notifications are unavailable");
  const text: string[] = [];
  for (const part of parts) {
    if (
      !record(part) ||
      typeof part.text !== "string" ||
      "data" in part ||
      "raw" in part ||
      "url" in part
    )
      return error(-32005, "Only text parts are supported");
    text.push(part.text);
  }
  const query = text.join(" ").trim();
  if (!query || query.length > 256) return error(-32602, "Send a query of 1 to 256 characters");
  const index = /\p{Script=Han}/u.test(query) ? "/zh/search-index.json" : "/search-index.json";
  try {
    const entries = await readPublicJson<SearchEntry[]>(index);
    const message = {
      messageId: crypto.randomUUID(),
      contextId: contextId ?? crypto.randomUUID(),
      role: "ROLE_AGENT",
      parts: [
        { text: searchMarkdown(entries, query, siteConfig.url, 5), mediaType: "text/markdown" },
      ],
    };
    return Response.json({ jsonrpc: "2.0", id, result: { message } }, { headers });
  } catch {
    return error(-32603, "Documentation search is temporarily unavailable");
  }
}
