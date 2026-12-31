/**
 * WebMCP: the site's tools for an agent running in the visitor's browser
 * (https://webmachinelearning.github.io/webmcp/). The build turns this file into `/webmcp.js`
 * with the tool list appended (`scripts/build-agent-readiness.ts`); the page loads it after the
 * `load` event, and only where the browser has a registration API, so it costs nothing anywhere
 * else. It imports nothing: it is served as it is.
 *
 * The tools are those of the MCP server (their names, descriptions and schemas as `tools/list`
 * gives them) and run there, through the site's own `/mcp` endpoint, so the answers are the same
 * an MCP client gets; one more tool opens the playground on a component.
 */

/** A tool as the build lists it. */
export interface PageTool {
  name: string;
  title?: string;
  description: string;
  inputSchema: Record<string, unknown>;
  /** As the MCP server gives them: a browser reads those it knows. */
  annotations?: Readonly<Record<string, boolean | string>>;
  run:
    | { kind: "mcp"; endpoint: string }
    | {
        kind: "navigate";
        /** The page to open, with `{name}` where the component's name goes. */
        template: string;
        /** The names it accepts, canonical case. */
        names: readonly string[];
      };
}

/** What a tool returns: the shape of an MCP `CallToolResult`, which the WebMCP explainer also uses. */
export interface ToolResult {
  content: Array<{ type: "text"; text: string }>;
  isError?: boolean;
}

export const OUTPUT_SCHEMA = {
  type: "object",
  properties: {
    content: {
      type: "array",
      items: {
        type: "object",
        properties: { type: { const: "text" }, text: { type: "string" } },
        required: ["type", "text"],
      },
    },
    isError: { type: "boolean" },
  },
  required: ["content"],
} as const;

type Execute = (
  input: Record<string, unknown>,
  options?: { signal?: AbortSignal },
) => Promise<ToolResult>;
type RegisterTool = (tool: Record<string, unknown>, options?: { signal?: AbortSignal }) => unknown;

interface ToolHost {
  registerTool?: RegisterTool;
}

/** The parts of the page's global scope this module touches. */
export interface PageScope {
  document?: { modelContext?: ToolHost };
  navigator?: { modelContext?: ToolHost };
  toolManager?: ToolHost;
  fetch: (input: string, init?: RequestInit) => Promise<Response>;
  location: { assign(url: string): void };
  setTimeout: (callback: () => void, ms: number) => unknown;
}

/**
 * Where to register, in the order the sources ask for it: `document.modelContext.registerTool`
 * (what Chrome's preview and Cloudflare's check use, a flat tool), `window.toolManager.registerTool`
 * (the current specification draft: the description under `naturalLanguageProperties`), then
 * `navigator.modelContext.registerTool` (older Chrome builds, flat).
 */
export function findRegistrar(
  scope: PageScope,
): { register: RegisterTool; shape: "flat" | "natural" } | undefined {
  const hosts: Array<[ToolHost | undefined, "flat" | "natural"]> = [
    [scope.document?.modelContext, "flat"],
    [scope.toolManager, "natural"],
    [scope.navigator?.modelContext, "flat"],
  ];
  for (const [host, shape] of hosts) {
    const register = host?.registerTool;
    if (typeof register === "function") return { register: register.bind(host), shape };
  }
  return undefined;
}

const failure = (text: string): ToolResult => ({
  content: [{ type: "text", text }],
  isError: true,
});

/** The callback that runs a tool: a call to the MCP endpoint, or opening a page. */
export function executorOf(tool: PageTool, scope: PageScope): Execute {
  const run = tool.run;
  if (run.kind === "navigate")
    return async (input) => {
      const asked = String(input.name ?? "");
      const name = run.names.find((known) => known.toLowerCase() === asked.toLowerCase());
      if (name === undefined)
        return failure(`No component named "${asked}". Find the name with search_components.`);
      const url = run.template.replace("{name}", encodeURIComponent(name));
      // Answer first, then leave the page: a result sent from an unloaded page is lost.
      scope.setTimeout(() => scope.location.assign(url), 0);
      return { content: [{ type: "text", text: `Opening the playground on ${name}: ${url}` }] };
    };
  return async (input, options) => {
    try {
      const response = await scope.fetch(run.endpoint, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          accept: "application/json, text/event-stream",
        },
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: 1,
          method: "tools/call",
          params: { name: tool.name, arguments: input },
        }),
        ...(options?.signal ? { signal: options.signal } : {}),
      });
      const body = (await response.json()) as { result?: ToolResult; error?: { message: string } };
      return (
        body.result ?? failure(body.error?.message ?? `The server answered ${response.status}.`)
      );
    } catch (error) {
      return failure(`The tool could not be reached: ${(error as Error).message}`);
    }
  };
}

/** The tool as the registration API takes it. */
export function registration(
  tool: PageTool,
  shape: "flat" | "natural",
  execute: Execute,
): Record<string, unknown> {
  const described = {
    ...(tool.title ? { title: tool.title } : {}),
    description: tool.description,
    inputSchema: tool.inputSchema,
    annotations: { readOnlyHint: false, ...tool.annotations },
  };
  return shape === "flat"
    ? { name: tool.name, ...described, execute }
    : {
        name: tool.name,
        naturalLanguageProperties: { ...described, outputSchema: OUTPUT_SCHEMA },
        execute,
      };
}

/**
 * Registers every tool with the first registration API the page has; returns how many were
 * accepted and a function that unregisters them all. With no API it does nothing.
 */
export async function start(
  tools: readonly PageTool[],
  scope: PageScope = globalThis as unknown as PageScope,
): Promise<{ registered: number; stop: () => void }> {
  const controller = new AbortController();
  const stop = () => controller.abort();
  const registrar = findRegistrar(scope);
  if (registrar === undefined) return { registered: 0, stop };
  let registered = 0;
  for (const tool of tools) {
    try {
      await registrar.register(registration(tool, registrar.shape, executorOf(tool, scope)), {
        signal: controller.signal,
      });
      registered++;
    } catch {
      // A name already taken, or tools not allowed in this frame: the other tools still count.
    }
  }
  return { registered, stop };
}
