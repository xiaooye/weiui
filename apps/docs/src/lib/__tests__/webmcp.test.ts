import { describe, expect, it, vi } from "vitest";
import {
  executorOf,
  findRegistrar,
  OUTPUT_SCHEMA,
  type PageScope,
  type PageTool,
  registration,
  start,
} from "../webmcp";

const search: PageTool = {
  name: "search_components",
  title: "Search components",
  description: "Find components.",
  inputSchema: { type: "object", properties: { query: { type: "string" } }, required: ["query"] },
  annotations: { readOnlyHint: true },
  run: { kind: "mcp", endpoint: "/mcp" },
};
const playground: PageTool = {
  name: "open_playground",
  description: "Open the playground.",
  inputSchema: { type: "object", properties: { name: { type: "string" } }, required: ["name"] },
  run: {
    kind: "navigate",
    template: "/playground?c={name}&p=e30%3D",
    names: ["Button", "DataTable"],
  },
};

function scope(extra: Partial<PageScope> = {}): PageScope & { assigned: string[] } {
  const assigned: string[] = [];
  return {
    fetch: vi.fn(),
    location: { assign: (url: string) => assigned.push(url) },
    setTimeout: (callback: () => void) => callback(),
    assigned,
    ...extra,
  };
}

describe("findRegistrar", () => {
  it("prefers document.modelContext, then window.toolManager, then navigator.modelContext", () => {
    const a = { registerTool: vi.fn() };
    const b = { registerTool: vi.fn() };
    const c = { registerTool: vi.fn() };
    expect(
      findRegistrar(
        scope({ document: { modelContext: a }, toolManager: b, navigator: { modelContext: c } }),
      )?.shape,
    ).toBe("flat");
    expect(findRegistrar(scope({ toolManager: b, navigator: { modelContext: c } }))?.shape).toBe(
      "natural",
    );
    const last = findRegistrar(scope({ navigator: { modelContext: c } }));
    last?.register({});
    expect(c.registerTool).toHaveBeenCalled();
    expect(findRegistrar(scope({ document: { modelContext: {} } }))).toBeUndefined();
  });
});

describe("registration", () => {
  const execute = async () => ({ content: [] });

  it("is flat for modelContext", () => {
    expect(registration(search, "flat", execute)).toEqual({
      name: "search_components",
      title: "Search components",
      description: "Find components.",
      inputSchema: search.inputSchema,
      annotations: { readOnlyHint: true },
      execute,
    });
  });

  it("puts the description under naturalLanguageProperties, with an output schema, for toolManager", () => {
    expect(registration(playground, "natural", execute)).toEqual({
      name: "open_playground",
      naturalLanguageProperties: {
        description: "Open the playground.",
        inputSchema: playground.inputSchema,
        annotations: { readOnlyHint: false },
        outputSchema: OUTPUT_SCHEMA,
      },
      execute,
    });
  });
});

describe("executorOf", () => {
  it("calls the MCP endpoint with tools/call and returns its result", async () => {
    const result = { content: [{ type: "text" as const, text: "Dialog" }] };
    const page = scope({
      fetch: vi.fn(async () => new Response(JSON.stringify({ jsonrpc: "2.0", id: 1, result }))),
    });
    expect(await executorOf(search, page)({ query: "modal" })).toEqual(result);
    const [url, init] = vi.mocked(page.fetch).mock.calls[0] ?? [];
    expect(url).toBe("/mcp");
    expect(JSON.parse(String(init?.body))).toEqual({
      jsonrpc: "2.0",
      id: 1,
      method: "tools/call",
      params: { name: "search_components", arguments: { query: "modal" } },
    });
  });

  it("turns a JSON-RPC error or a network failure into an error result", async () => {
    const rejected = scope({
      fetch: vi.fn(
        async () =>
          new Response(JSON.stringify({ error: { message: "bad input" } }), { status: 400 }),
      ),
    });
    expect(await executorOf(search, rejected)({})).toEqual({
      content: [{ type: "text", text: "bad input" }],
      isError: true,
    });
    const offline = scope({ fetch: vi.fn(async () => Promise.reject(new Error("offline"))) });
    expect((await executorOf(search, offline)({ query: "x" })).isError).toBe(true);
  });

  it("opens the playground on a known name, in its own case, and refuses an unknown one", async () => {
    const page = scope();
    const opened = await executorOf(playground, page)({ name: "datatable" });
    expect(page.assigned).toEqual(["/playground?c=DataTable&p=e30%3D"]);
    expect(opened.isError).toBeUndefined();
    const refused = await executorOf(playground, page)({ name: "Nope" });
    expect(refused.isError).toBe(true);
    expect(page.assigned).toHaveLength(1);
  });
});

describe("start", () => {
  it("registers every tool with a signal, counts refusals out, and does nothing without an API", async () => {
    const registerTool = vi.fn(
      async (tool: Record<string, unknown>, _options?: { signal?: AbortSignal }) => {
        if (tool.name === "open_playground") throw new Error("taken");
      },
    );
    const result = await start(
      [search, playground],
      scope({ document: { modelContext: { registerTool } } }),
    );
    expect(result.registered).toBe(1);
    const signal = registerTool.mock.calls[0]?.[1];
    expect(signal?.signal?.aborted).toBe(false);
    result.stop();
    expect(signal?.signal?.aborted).toBe(true);
    expect((await start([search], scope())).registered).toBe(0);
  });
});
