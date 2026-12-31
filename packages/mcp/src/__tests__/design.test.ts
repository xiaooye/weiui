import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import {
  createDocument,
  type Document,
  decodeShare,
  designFile,
  designJson,
  encodeShare,
  exportJson,
  MAX_SHARE_BYTES,
  revisionOf,
  templateDocument,
} from "@weiui/composer-engine";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createServer } from "../server.js";
import { COMPOSER_URL } from "../tools/design.js";

/** What a design tool answers: every field is optional, as a refusal leaves most of them out. */
interface Answer {
  readonly ok?: boolean;
  readonly revision?: string;
  readonly file?: string;
  readonly code?: string;
  readonly components?: Readonly<Record<string, unknown>>;
  readonly commands?: Readonly<Record<string, unknown>>;
  readonly notInCatalog?: unknown;
  readonly url?: string;
  readonly bytes?: number;
  readonly compressed?: boolean;
  readonly note?: string;
  readonly reason?: string;
  readonly links?: string;
  readonly changes?: unknown;
  readonly cut?: unknown;
  readonly path?: unknown;
  readonly document?: Document & {
    readonly format?: string;
    readonly name?: string;
    readonly document?: Document;
  };
  readonly name?: string;
  readonly theme?: unknown;
  readonly templates?: readonly { readonly name: string }[];
  readonly nodes?: readonly { readonly id: string }[];
  readonly diagnostics?: readonly Record<string, unknown>[] | null;
  readonly diagnosticsTotal?: number;
  readonly issues?: readonly {
    readonly code?: string;
    readonly message?: string;
    readonly path?: string;
    readonly allowed?: readonly unknown[];
  }[];
}
const DESIGN_TOOLS = [
  "describe_design",
  "read_design",
  "edit_design",
  "export_design",
  "start_design",
  "open_in_composer",
];

async function connect(options: { designFiles?: boolean; composerUrl?: string }) {
  const server = createServer(options);
  const [clientSide, serverSide] = InMemoryTransport.createLinkedPair();
  const client = new Client({ name: "test", version: "0" });
  await Promise.all([server.connect(serverSide), client.connect(clientSide)]);
  return client;
}
/** Calls a design tool and returns its JSON answer and whether it was reported as an error. */
async function call(client: Client, name: string, args: Record<string, unknown> = {}) {
  const result = await client.callTool({ name, arguments: args });
  const content = result.content as Array<{ type: string; text: string }>;
  const answer = JSON.parse(content.map((part) => part.text).join("")) as Answer;
  return { answer, error: result.isError === true };
}
const insert = (component: string, index: number, id: string) => ({
  type: "insert",
  component,
  at: { parent: "root", index },
  id,
});

describe("design tools with files", () => {
  let client: Client;
  let dir: string;
  beforeAll(async () => {
    client = await connect({ designFiles: true });
  });
  afterAll(async () => {
    await client.close();
  });
  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), "weiui-design-"));
  });
  afterEach(() => {
    rmSync(dir, { recursive: true, force: true });
  });
  const file = (name = "design.json") => join(dir, name);
  const seed = (name = "design.json") => {
    const path = file(name);
    writeFileSync(path, exportJson(createDocument()));
    return { path, revision: revisionOf(createDocument()) };
  };

  it("describe_design lists the components and the commands", async () => {
    const { answer, error } = await call(client, "describe_design");
    expect(error).toBe(false);
    expect(answer.ok).toBe(true);
    expect(Object.keys(answer.components ?? {})).toContain("Alert");
    expect(Object.keys(answer.commands ?? {}).sort()).toEqual([
      "field",
      "graft",
      "insert",
      "layout",
      "load",
      "move",
      "prop",
      "remove",
      "replace",
      "text",
      "unwrap",
      "wrap",
    ]);
    expect(answer.notInCatalog).toBeDefined();
  });

  it("edit_design wraps nodes in a row and adds beside them in one batch", async () => {
    const path = file();
    const { answer, error } = await call(client, "edit_design", {
      file: path,
      commands: [
        insert("Heading", 0, "title"),
        { type: "wrap", ids: ["title"], layout: "row", id: "line" },
        { type: "insert", component: "Badge", at: { parent: "line", index: 1 }, id: "tag" },
      ],
    });
    expect(error).toBe(false);
    expect(answer).toMatchObject({ ok: true });
    const written = JSON.parse(readFileSync(path, "utf8"));
    const nodes = (written.document ?? written).nodes as { id: string; children?: unknown }[];
    expect(nodes.find((node) => node.id === "line")?.children).toEqual(["title", "tag"]);
    const refused = await call(client, "edit_design", {
      file: path,
      commands: [{ type: "unwrap", id: "root" }],
    });
    expect(refused.answer.ok).toBe(false);
  });

  it("edit_design replaces the root's component in place, saying so", async () => {
    const path = file();
    const { answer, error } = await call(client, "edit_design", {
      file: path,
      commands: [insert("Heading", 0, "title"), { type: "replace", id: "root", component: "Grid" }],
    });
    expect(error).toBe(false);
    expect(answer.changes).toContainEqual({
      type: "replaced",
      id: "root",
      before: "Stack",
      after: "Grid",
    });
    const written = JSON.parse(readFileSync(path, "utf8"));
    const nodes = (written.document ?? written).nodes as {
      id: string;
      component: string;
      children?: unknown;
    }[];
    expect(nodes.find((node) => node.id === "root")).toMatchObject({
      component: "Grid",
      children: ["title"],
    });
  });

  it("describe_design gives only the components asked for", async () => {
    const { answer } = await call(client, "describe_design", { components: ["Alert"] });
    expect(Object.keys(answer.components ?? {})).toEqual(["Alert"]);
    expect(answer.notInCatalog).toBeUndefined();
  });

  it("describe_design says an opt-in component's risk, a one-node part and a required part", async () => {
    const { answer } = await call(client, "describe_design", {
      components: ["Dialog", "Dialog.trigger", "Dialog.content"],
    });
    const parts = answer.components as Record<
      string,
      { optIn?: string; children?: string; requires?: string[] }
    >;
    expect(parts.Dialog?.optIn).toMatch(/overlay/);
    expect(parts["Dialog.trigger"]?.optIn).toBeUndefined();
    expect(parts["Dialog.trigger"]?.children).toBe("node");
    expect(parts["Dialog.content"]?.requires).toEqual(["Dialog.title"]);
  });

  it("edit_design refuses a second node in a part that holds one", async () => {
    const { path, revision } = seed();
    const dialog = {
      type: "insert",
      component: "Dialog",
      at: { parent: "root", index: 0 },
      id: "d",
    };
    const trigger = {
      type: "graft",
      at: { parent: "d", index: 0 },
      root: "t",
      nodes: [
        { id: "t", component: "Dialog.trigger", children: ["b"] },
        { id: "b", component: "Button", children: "Open" },
      ],
    };
    const first = await call(client, "edit_design", {
      file: path,
      base: revision,
      commands: [dialog, trigger],
    });
    expect(first.answer.ok).toBe(true);
    const second = await call(client, "edit_design", {
      file: path,
      base: first.answer.revision,
      commands: [{ ...insert("Button", 1, "c"), at: { parent: "t", index: 1 } }],
    });
    expect(second.answer.ok).toBe(false);
    expect(second.answer.issues?.[0]?.message).toContain("holds exactly one node");
    expect(second.answer.issues?.[0]?.allowed).toEqual(["Button"]);
  });

  it("edit_design sets a table's rows with a prop command, and refuses a row that is not flat", async () => {
    const path = file();
    const rows = [
      { name: "Ada", age: 36, admin: true },
      { name: "Lin", age: 29, admin: null },
    ];
    const made = await call(client, "edit_design", {
      file: path,
      commands: [insert("DataTable", 0, "t")],
    });
    expect(made.answer.ok).toBe(true);
    const set = await call(client, "edit_design", {
      file: path,
      base: made.answer.revision,
      commands: [{ type: "prop", id: "t", key: "data", value: rows }],
    });
    expect(set.error).toBe(false);
    expect(set.answer.changes).toContainEqual(
      expect.objectContaining({ type: "prop", id: "t", key: "data", after: rows }),
    );
    const nested = await call(client, "edit_design", {
      file: path,
      base: set.answer.revision,
      commands: [{ type: "prop", id: "t", key: "data", value: [{ name: { first: "Ada" } }] }],
    });
    expect(nested.answer.ok).toBe(false);
    // Where in the rows, and what is there: the row and the key, as the catalog's paths go.
    expect(nested.answer.issues?.[0]).toMatchObject({
      code: "invalid-prop",
      path: "nodes.t.props.data.0.name",
      message: 'Row 1: "name" holds an object: a record is flat.',
      found: "object",
      command: 0,
    });
  });

  it("describe_design refuses a name that is not in the catalog", async () => {
    const { answer, error } = await call(client, "describe_design", { components: ["Nope"] });
    expect(error).toBe(true);
    expect(answer.issues?.[0]?.allowed).toContain("Alert");
  });

  it("edit_design makes a file from nothing", async () => {
    const path = file();
    const { answer, error } = await call(client, "edit_design", {
      file: path,
      commands: [insert("Heading", 0, "title")],
    });
    expect(error).toBe(false);
    expect(answer).toMatchObject({ ok: true, file: path });
    expect(answer.changes).toEqual([
      { type: "added", id: "title", component: "Heading", parent: "root", index: 0 },
    ]);
    const written = JSON.parse(readFileSync(path, "utf8"));
    // A new file is a design file, named after the file.
    expect(written).toMatchObject({ format: "weiui-composer", version: 1, name: "design" });
    expect(written.document.nodes.map((node: { id: string }) => node.id)).toEqual([
      "root",
      "title",
    ]);
    expect(revisionOf(written.document)).toBe(answer.revision);
  });

  it("edit_design refuses to change a file that exists without a base, and leaves it", async () => {
    const { path } = seed();
    const before = readFileSync(path, "utf8");
    const { answer, error } = await call(client, "edit_design", {
      file: path,
      commands: [insert("Divider", 0, "rule")],
    });
    expect(error).toBe(true);
    expect(answer.issues?.[0]).toMatchObject({ code: "stale-revision", path: "base" });
    expect(readFileSync(path, "utf8")).toBe(before);
  });

  it("edit_design refuses a stale base and says the current revision", async () => {
    const { path, revision } = seed();
    const before = readFileSync(path, "utf8");
    const { answer, error } = await call(client, "edit_design", {
      file: path,
      base: "0000000000000000",
      commands: [insert("Divider", 0, "rule")],
    });
    expect(error).toBe(true);
    expect(answer.issues?.[0]?.code).toBe("stale-revision");
    expect(answer.revision).toBe(revision);
    expect(readFileSync(path, "utf8")).toBe(before);
  });

  it("edit_design changes a file when the base is the revision read", async () => {
    const { path } = seed();
    const read = await call(client, "read_design", { file: path });
    const { answer, error } = await call(client, "edit_design", {
      file: path,
      base: read.answer.revision,
      commands: [{ type: "text", id: "title", value: "Hello" }],
    });
    expect(error).toBe(false);
    expect(answer.changes).toEqual([
      { type: "text", id: "title", before: "Weekly digest", after: "Hello" },
    ]);
    expect(
      JSON.parse(readFileSync(path, "utf8")).nodes.find(
        (node: { id: string }) => node.id === "title",
      ).children,
    ).toBe("Hello");
    expect(answer.revision).not.toBe(read.answer.revision);
  });

  it("edit_design leaves the file byte for byte as it was when a batch is refused", async () => {
    const { path, revision } = seed();
    const before = readFileSync(path);
    const { answer, error } = await call(client, "edit_design", {
      file: path,
      base: revision,
      commands: [insert("Divider", 0, "rule"), { type: "remove", id: "root" }],
    });
    expect(error).toBe(true);
    expect(answer.issues?.[0]).toMatchObject({ command: 1, path: "commands.1.id" });
    expect(readFileSync(path).equals(before)).toBe(true);
  });

  it("edit_design does not rewrite a file for a batch that changes nothing", async () => {
    const { path, revision } = seed();
    writeFileSync(path, `${exportJson(createDocument())}\n\n`);
    const before = readFileSync(path);
    const { answer } = await call(client, "edit_design", {
      file: path,
      base: revision,
      commands: [{ type: "select", id: "title" }],
    });
    expect(answer).toMatchObject({ ok: true, changes: [] });
    expect(readFileSync(path).equals(before)).toBe(true);
  });

  it("edit_design refuses a file that is not a design, and does not overwrite it", async () => {
    const path = file("other.json");
    writeFileSync(path, '{"name": "package", "version": "1.0.0"}');
    const before = readFileSync(path);
    const { answer, error } = await call(client, "edit_design", {
      file: path,
      commands: [insert("Divider", 0, "rule")],
    });
    expect(error).toBe(true);
    expect(answer.issues?.length).toBeGreaterThan(0);
    expect(readFileSync(path).equals(before)).toBe(true);
  });

  it("edit_design refuses a file that is not JSON, and does not overwrite it", async () => {
    const path = file();
    writeFileSync(path, "not json");
    const { error } = await call(client, "edit_design", {
      file: path,
      commands: [insert("Divider", 0, "rule")],
    });
    expect(error).toBe(true);
    expect(readFileSync(path, "utf8")).toBe("not json");
  });

  it.each(["design.txt", "design", "design.json.bak"])(
    "refuses the path %s: a design is a .json file",
    async (name) => {
      for (const tool of ["read_design", "edit_design", "export_design"]) {
        const { answer, error } = await call(client, tool, {
          file: file(name),
          commands: [insert("Divider", 0, "rule")],
          target: "json",
        });
        expect(error, tool).toBe(true);
        expect(answer.issues?.[0], tool).toMatchObject({
          path: "file",
          message: expect.stringContaining(".json"),
        });
      }
    },
  );

  it("read_design reads the whole design with its revision", async () => {
    const { path, revision } = seed();
    const { answer, error } = await call(client, "read_design", { file: path });
    expect(error).toBe(false);
    expect(answer.revision).toBe(revision);
    expect(answer.nodes?.map((node: { id: string }) => node.id)).toEqual([
      "root",
      "title",
      "detail",
      "updates",
      "save",
    ]);
    expect(answer.cut).toEqual([]);
  });

  it("read_design reads one node, or the levels asked for, naming what it cut", async () => {
    const { path } = seed();
    const node = await call(client, "read_design", { file: path, id: "detail" });
    expect(node.answer.nodes?.map((item: { id: string }) => item.id)).toEqual(["detail"]);
    expect(node.answer.path).toEqual([{ id: "root", component: "Stack" }]);
    const top = await call(client, "read_design", { file: path, depth: 0 });
    expect(top.answer.nodes?.map((item: { id: string }) => item.id)).toEqual(["root"]);
    expect(top.answer.cut).toEqual(["root"]);
  });

  it("read_design says a file that does not exist is not there", async () => {
    const { answer, error } = await call(client, "read_design", { file: file("missing.json") });
    expect(error).toBe(true);
    expect(answer.issues?.[0]?.message).toContain("does not exist");
  });

  it("read_design refuses a node that is not in the design", async () => {
    const { path } = seed();
    const { answer, error } = await call(client, "read_design", { file: path, id: "ghost" });
    expect(error).toBe(true);
    expect(answer.issues?.[0]?.path).toBe("id");
  });

  it("refuses `file` and `document` together, and neither", async () => {
    const { path } = seed();
    for (const args of [{ file: path, document: createDocument() }, {}]) {
      const { error } = await call(client, "read_design", args);
      expect(error).toBe(true);
    }
  });

  it.each(["react", "vue", "svelte", "elements", "json"])(
    "export_design gives the design as %s",
    async (target) => {
      const { path, revision } = seed();
      const { answer, error } = await call(client, "export_design", { file: path, target });
      expect(error).toBe(false);
      expect(answer.revision).toBe(revision);
      expect(answer.code).toContain("Weekly digest");
      if (target === "json") expect(answer.code).toBe(exportJson(createDocument()));
      else
        expect(answer.code).toContain(target === "elements" ? "defineStack()" : "import { Stack");
    },
  );

  it("edit_design sets a node's layout, and export_design writes it as the runtime says it", async () => {
    const { path, revision } = seed();
    const described = await call(client, "describe_design", { components: ["Stack"] });
    expect(described.answer.commands?.layout).toMatch(/spacing units/);
    expect(described.answer.components?.Stack).toMatchObject({ flow: "stack" });
    const refused = await call(client, "edit_design", {
      file: path,
      base: revision,
      commands: [{ type: "layout", id: "save", layout: { maxWidth: "400px" } }],
    });
    expect(refused.answer.ok).toBe(false);
    expect(refused.answer.issues?.[0]).toMatchObject({
      code: "invalid-layout",
      path: "commands.0.layout.maxWidth",
    });
    const { answer } = await call(client, "edit_design", {
      file: path,
      base: revision,
      commands: [{ type: "layout", id: "save", layout: { maxWidth: 100 } }],
    });
    expect(answer).toMatchObject({
      ok: true,
      changes: [{ type: "layout", id: "save", after: { maxWidth: 100 } }],
    });
    // React says it by its components' props: none says a greatest width.
    const react = await call(client, "export_design", { file: path, target: "react" });
    expect(react.answer.ok).toBe(false);
    expect(JSON.stringify(react.answer)).toMatch(/maxWidth has no component prop/);
    const vue = await call(client, "export_design", { file: path, target: "vue" });
    expect(vue.answer.code).toContain('style="max-inline-size: calc(var(--wui-spacing-1) * 100)"');
  });

  it("export_design refuses a runtime that lacks a node's component, naming the node", async () => {
    const path = file("chart.json");
    const doc = createDocument();
    const nodes = [
      { ...doc.nodes[0], children: ["sales"] },
      {
        id: "sales",
        component: "Chart",
        props: { kind: "bar", data: [{ month: "Jan", n: 1 }], dataKeys: ["n"] },
      },
    ];
    writeFileSync(path, exportJson({ ...doc, nodes } as never));
    const react = await call(client, "export_design", { file: path, target: "react" });
    expect(react.error).toBe(false);
    expect(react.answer.code).toContain("<BarChart");
    const vue = await call(client, "export_design", { file: path, target: "vue" });
    expect(vue.error).toBe(true);
    expect(vue.answer.issues?.[0]).toMatchObject({
      code: "not-in-runtime",
      nodeId: "sales",
      allowed: ["react"],
    });
    expect(vue.answer.issues?.[0]?.message).toMatch(/"sales" is a Chart, which is React only/);
  });

  it("export_design refuses a missing file", async () => {
    const { error } = await call(client, "export_design", {
      file: file("missing.json"),
      target: "react",
    });
    expect(error).toBe(true);
  });

  it("writes into a subdirectory that exists", async () => {
    mkdirSync(join(dir, "sub"));
    const { answer } = await call(client, "edit_design", {
      file: join(dir, "sub", "d.json"),
      commands: [insert("Divider", 0, "rule")],
    });
    expect(answer.ok).toBe(true);
  });
});

describe("design tools without files", () => {
  let client: Client;
  beforeAll(async () => {
    client = await connect({});
  });
  afterAll(async () => {
    await client.close();
  });

  it("reports readOnlyHint on all six tools", async () => {
    const { tools } = await client.listTools();
    for (const name of DESIGN_TOOLS) {
      expect(tools.find((tool) => tool.name === name)?.annotations?.readOnlyHint, name).toBe(true);
    }
  });

  it("refuses `file` in every tool that takes one", async () => {
    for (const [tool, args] of [
      ["read_design", {}],
      ["edit_design", { commands: [insert("Divider", 0, "rule")] }],
      ["export_design", { target: "react" }],
    ] as const) {
      const { answer, error } = await call(client, tool, { file: "design.json", ...args });
      expect(error, tool).toBe(true);
      expect(answer.issues?.[0], tool).toMatchObject({
        path: "file",
        message: expect.stringContaining("no files"),
      });
    }
  });

  it("takes the document in and gives the new document out, storing nothing", async () => {
    const doc = createDocument();
    const { answer, error } = await call(client, "edit_design", {
      document: doc,
      commands: [{ type: "text", id: "title", value: "Hello" }],
    });
    expect(error).toBe(false);
    expect(answer.ok).toBe(true);
    if (!answer.document) throw new Error("no document in the answer");
    expect(answer.document.nodes.find((node) => node.id === "title")?.children).toBe("Hello");
    expect(answer.revision).toBe(revisionOf(answer.document));
    expect(answer.file).toBeUndefined();
  });

  it("takes the document as JSON text, too", async () => {
    const { answer } = await call(client, "read_design", {
      document: JSON.stringify(createDocument()),
    });
    expect(answer.ok).toBe(true);
    expect(answer.nodes).toHaveLength(5);
  });

  it("applies a batch to a document that names its revision as base", async () => {
    const doc = createDocument();
    const { answer } = await call(client, "edit_design", {
      document: doc,
      base: revisionOf(doc),
      commands: [insert("Divider", 0, "rule")],
    });
    expect(answer.ok).toBe(true);
    expect(answer.changes).toHaveLength(1);
  });

  it("refuses a stale base for a document", async () => {
    const { answer, error } = await call(client, "edit_design", {
      document: createDocument(),
      base: "0000000000000000",
      commands: [insert("Divider", 0, "rule")],
    });
    expect(error).toBe(true);
    expect(answer.issues?.[0]?.code).toBe("stale-revision");
  });

  it("refuses a document that is not valid, with every issue", async () => {
    const bad = { ...createDocument(), nodes: [{ id: "root", component: "Nope" }] };
    const { answer, error } = await call(client, "read_design", { document: bad });
    expect(error).toBe(true);
    expect(answer.issues?.length).toBeGreaterThan(0);
  });

  it("refuses text that is not JSON", async () => {
    const { answer, error } = await call(client, "read_design", { document: "{" });
    expect(error).toBe(true);
    expect(answer.issues?.[0]?.message).toBe("Not JSON.");
  });

  it("exports a document as code", async () => {
    const { answer, error } = await call(client, "export_design", {
      document: createDocument(),
      target: "svelte",
    });
    expect(error).toBe(false);
    expect(answer.code).toContain("@wx-dev/ui/svelte");
  });
});

describe("design files and templates", () => {
  let files: Client;
  let open: Client;
  let dir: string;
  beforeAll(async () => {
    files = await connect({ designFiles: true });
    open = await connect({});
  });
  afterAll(async () => {
    await files.close();
    await open.close();
  });
  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), "weiui-design-file-"));
  });
  afterEach(() => {
    rmSync(dir, { recursive: true, force: true });
  });
  const theme = { brand: "#0f766e", density: "compact" };
  const seedFile = (name = "page.json") => {
    const path = join(dir, name);
    writeFileSync(path, designJson({ name: "Page", theme, document: createDocument() } as never));
    return path;
  };

  it("read_design reads a design file with its name and theme", async () => {
    const { answer } = await call(files, "read_design", { file: seedFile() });
    expect(answer).toMatchObject({ ok: true, name: "Page", theme });
    expect(answer.revision).toBe(revisionOf(createDocument()));
  });

  it("edit_design keeps a design file's name and theme and writes the file form", async () => {
    const path = seedFile();
    const { answer } = await call(files, "edit_design", {
      file: path,
      base: revisionOf(createDocument()),
      commands: [{ type: "text", id: "title", value: "Hi" }],
    });
    expect(answer.ok).toBe(true);
    const written = JSON.parse(readFileSync(path, "utf8"));
    expect(written).toMatchObject({ format: "weiui-composer", name: "Page", theme });
    expect(revisionOf(written.document)).toBe(answer.revision);
  });

  it("refuses a design file from a newer version, and leaves it", async () => {
    const path = join(dir, "new.json");
    const text = JSON.stringify({
      format: "weiui-composer",
      version: 99,
      name: "x",
      document: createDocument(),
    });
    writeFileSync(path, text);
    const { answer, error } = await call(files, "edit_design", {
      file: path,
      base: "0",
      commands: [{ type: "remove", id: "title" }],
    });
    expect(error).toBe(true);
    expect(answer.issues?.[0]).toMatchObject({ code: "unsupported-version", path: "version" });
    expect(readFileSync(path, "utf8")).toBe(text);
  });

  it("gives a design file back in the form it came in, without files", async () => {
    const file = JSON.parse(designJson({ name: "Page", document: createDocument() }));
    const { answer } = await call(open, "edit_design", {
      document: file,
      commands: [{ type: "text", id: "title", value: "Hi" }],
    });
    expect(answer.document).toMatchObject({ format: "weiui-composer", name: "Page" });
    expect(revisionOf(answer.document?.document as Document)).toBe(answer.revision);
  });

  it("describe_design lists the templates when asked for everything", async () => {
    const { answer } = await call(open, "describe_design");
    expect(answer.templates?.map((item) => item.name)).toEqual([
      "login",
      "settings",
      "conversation",
    ]);
    const some = await call(open, "describe_design", { components: ["Button"] });
    expect(some.answer.templates).toBeUndefined();
  });

  it("start_design writes a template to a new file", async () => {
    const path = join(dir, "login.json");
    const { answer, error } = await call(files, "start_design", {
      file: path,
      template: "login",
      locale: "zh",
    });
    expect(error).toBe(false);
    expect(answer.revision).toBe(revisionOf(templateDocument("login", "zh")));
    const written = JSON.parse(readFileSync(path, "utf8"));
    expect(written).toMatchObject({ format: "weiui-composer", name: "登录" });
    const read = await call(files, "read_design", { file: path });
    expect(read.answer.revision).toBe(answer.revision);
  });

  it("start_design never overwrites a file", async () => {
    const path = seedFile();
    const before = readFileSync(path, "utf8");
    const { answer, error } = await call(files, "start_design", { file: path });
    expect(error).toBe(true);
    expect(answer.issues?.[0]?.path).toBe("file");
    expect(readFileSync(path, "utf8")).toBe(before);
  });

  it("start_design answers with the design file where it stores nothing", async () => {
    const { answer } = await call(open, "start_design", { template: "settings", name: "Mine" });
    expect(answer.document).toMatchObject({ format: "weiui-composer", name: "Mine" });
    const blank = await call(open, "start_design", {});
    expect(blank.answer.document?.document?.nodes).toHaveLength(1);
    const refused = await call(open, "start_design", { file: join(dir, "x.json") });
    expect(refused.error).toBe(true);
  });

  it("start_design refuses a template it does not have", async () => {
    const { answer, error } = await call(open, "start_design", { template: "chat" });
    expect(error).toBe(true);
    expect(answer.issues?.[0]).toMatchObject({
      path: "template",
      allowed: ["login", "settings", "conversation"],
    });
  });
});

describe("Composer links", () => {
  let files: Client;
  let open: Client;
  let dir: string;
  beforeAll(async () => {
    files = await connect({ designFiles: true });
    open = await connect({ composerUrl: "http://localhost:3000/composer" });
  });
  afterAll(async () => {
    await files.close();
    await open.close();
  });
  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), "weiui-design-link-"));
  });
  afterEach(() => {
    rmSync(dir, { recursive: true, force: true });
  });
  const theme = { brand: "#0f766e", density: "compact" as const };
  const design = { name: "Digest · 摘要", theme, document: createDocument("zh") };
  const seed = (name = "page.json") => {
    const path = join(dir, name);
    writeFileSync(path, designJson(design));
    return path;
  };
  /** A link the Composer would make for `text`. */
  const linkOf = async (text: string) =>
    `https://ui.wei-dev.com/composer${await encodeShare(text)}`;

  it("open_in_composer links a design file to the published Composer, compressed", async () => {
    const { answer, error } = await call(files, "open_in_composer", { file: seed() });
    expect(error).toBe(false);
    expect(COMPOSER_URL).toBe("https://ui.wei-dev.com/composer");
    expect(answer.url).toMatch(/^https:\/\/ui\.wei-dev\.com\/composer#design=1\.z\.[\w-]+$/);
    expect(answer.bytes).toBe(answer.url?.length);
    expect(answer.compressed).toBe(true);
    expect(answer.revision).toBe(revisionOf(design.document));
    expect(answer.note).toContain("Digest · 摘要");
    const hash = (answer.url ?? "").slice((answer.url ?? "").indexOf("#"));
    expect(await decodeShare(hash)).toEqual({ ok: true, text: designJson(design) });
  });

  it("open_in_composer takes the page from the server's option or from `base`", async () => {
    const document = designJson(design);
    const local = await call(open, "open_in_composer", { document });
    expect(local.answer.url).toMatch(/^http:\/\/localhost:3000\/composer#design=1\.z\./);
    const given = await call(open, "open_in_composer", {
      document,
      base: "http://127.0.0.1:4000/zh/composer#old",
    });
    expect(given.answer.url).toMatch(/^http:\/\/127\.0\.0\.1:4000\/zh\/composer#design=1\.z\./);
    for (const base of ["javascript:alert(1)", "not a page"]) {
      const { answer, error } = await call(open, "open_in_composer", { document, base });
      expect(error, base).toBe(true);
      expect(answer.issues?.[0]?.path, base).toBe("base");
    }
  });

  it("open_in_composer refuses a design too large for a link, saying to import the file", async () => {
    const path = join(dir, "large.json");
    const texts = Array.from({ length: 150 }, (_, index) => ({
      id: `t${index}`,
      component: "Text",
      children: `${index} `.repeat(5000).slice(0, 9000),
    }));
    const document = {
      ...createDocument("en", "blank"),
      nodes: [{ id: "root", component: "Stack", children: texts.map((t) => t.id) }, ...texts],
    };
    writeFileSync(path, designJson({ name: "Large", document } as never));
    const { answer, error } = await call(files, "open_in_composer", { file: path });
    expect(error).toBe(true);
    expect(answer.reason).toBe("too-large");
    expect(answer.url).toBeUndefined();
    expect(answer.issues?.[0]).toMatchObject({
      path: "file",
      hint: expect.stringContaining("Import file"),
    });
  });

  it("read_design reads the design a link carries: a whole link, its fragment, or without #", async () => {
    const link = await linkOf(designJson(design));
    const hash = link.slice(link.indexOf("#"));
    for (const given of [link, hash, hash.slice(1)]) {
      const { answer, error } = await call(open, "read_design", { link: given });
      expect(error, given).toBe(false);
      expect(answer).toMatchObject({ ok: true, name: design.name, theme });
      expect(answer.revision).toBe(revisionOf(design.document));
    }
  });

  it("round-trips: open_in_composer's link reads back as the same design", async () => {
    const made = await call(files, "open_in_composer", { file: seed() });
    const read = await call(files, "read_design", { link: made.answer.url });
    expect(read.answer.revision).toBe(made.answer.revision);
  });

  it("start_design saves a link's design to a new file, never over one", async () => {
    const link = await linkOf(designJson(design));
    const path = join(dir, "from-link.json");
    const { answer, error } = await call(files, "start_design", { link, file: path });
    expect(error).toBe(false);
    expect(answer.revision).toBe(revisionOf(design.document));
    expect(readFileSync(path, "utf8")).toBe(designJson(design));
    const again = await call(files, "start_design", { link, file: path });
    expect(again.error).toBe(true);
    expect(again.answer.issues?.[0]?.path).toBe("file");
    const renamed = await call(open, "start_design", { link, name: "Mine" });
    expect(renamed.answer.document).toMatchObject({ format: "weiui-composer", name: "Mine" });
    const mixed = await call(open, "start_design", { link, template: "login" });
    expect(mixed.error).toBe(true);
    expect(mixed.answer.issues?.[0]?.path).toBe("template");
  });

  it("edit_design and export_design take a link as the design", async () => {
    const link = await linkOf(designJson(design));
    const edited = await call(open, "edit_design", {
      link,
      base: revisionOf(design.document),
      commands: [insert("Divider", 0, "rule")],
    });
    expect(edited.error).toBe(false);
    expect(edited.answer.document).toMatchObject({ format: "weiui-composer", name: design.name });
    const exported = await call(open, "export_design", { link, target: "react" });
    expect(exported.answer.code).toContain("import { Stack");
  });

  it("refuses a link with no design, a damaged one, a newer one and a deflate bomb", async () => {
    const bomb = new Blob([new Uint8Array(MAX_SHARE_BYTES + 1)])
      .stream()
      .pipeThrough(new CompressionStream("deflate-raw"));
    const packed = new Uint8Array(await new Response(bomb).arrayBuffer());
    const data = btoa(String.fromCharCode(...packed))
      .replace(/\+/g, "-")
      .replace(/\//g, "_");
    for (const [link, reason] of [
      ["https://ui.wei-dev.com/composer", "corrupt"],
      ["https://ui.wei-dev.com/composer#design=1.z.!!!", "corrupt"],
      ["#design=1.z.AAAA", "corrupt"],
      ["#design=9.z.AAAA", "version"],
      [`#design=1.z.${data.replace(/=+$/, "")}`, "too-large"],
      [`#design=1.b.${"A".repeat(3 * 1024 * 1024)}`, "too-large"],
    ] as const) {
      const { answer, error } = await call(open, "read_design", { link });
      expect(error, link.slice(0, 40)).toBe(true);
      expect(answer.reason, link.slice(0, 40)).toBe(reason);
      expect(answer.issues?.[0]?.path).toBe("link");
    }
  });

  it("refuses a link whose design the envelope check refuses, with its issues", async () => {
    const link = await linkOf(JSON.stringify({ format: "weiui-composer", version: 99 }));
    const { answer, error } = await call(open, "read_design", { link });
    expect(error).toBe(true);
    expect(answer.reason).toBeUndefined();
    expect(answer.issues?.[0]).toMatchObject({ code: "unsupported-version", path: "version" });
  });

  it("takes one source: a link with a file or a document is refused", async () => {
    const link = await linkOf(designJson(design));
    const { error } = await call(files, "read_design", { link, document: createDocument() });
    expect(error).toBe(true);
  });

  it("describe_design says how a design travels to and from the Composer", async () => {
    const { answer } = await call(open, "describe_design");
    expect(answer.links).toContain("open_in_composer");
  });

  describe("accessibility diagnostics", () => {
    const revision = revisionOf(design.document);
    const named = {
      code: "WUI103",
      nodeId: "close",
      component: "Button",
      part: "root",
      message: "The button has no accessible name. Give it text or a label.",
      docs: "/docs/diagnostics#wui103",
    };
    const unknown = { ...named, code: "WUI999", docs: "/zh/docs/diagnostics#wui999" };
    /** Copy for agent's text, as the Composer's English note writes it, around `json`. */
    const copied = async (json: string) =>
      `A WeiUI Composer design, “${design.name}”, revision ${revision}. Its accessibility diagnostics as drawn (WeiUI Core's inspect; an empty list: checked, nothing found; null: not checked), as JSON:\n${json}\nRead it with the WeiUI MCP tool read_design, passing the link below as \`link\`. The design is inside the link itself:\n${await linkOf(designJson(design))}`;
    const line = (list: unknown, of = revision) =>
      JSON.stringify({ revision: of, diagnostics: list });

    it("gives the list of this revision, docs made whole on the Composer's site, the table's fix", async () => {
      const { answer, error } = await call(open, "read_design", {
        link: await copied(line([named, unknown])),
      });
      expect(error).toBe(false);
      expect(answer.revision).toBe(revision);
      expect(answer.note).toBeUndefined();
      expect(answer.diagnostics).toEqual([
        {
          ...named,
          docs: "http://localhost:3000/docs/diagnostics#wui103",
          fix: expect.stringContaining("aria-label"),
        },
        { ...unknown, docs: "http://localhost:3000/zh/docs/diagnostics#wui999" },
      ]);
      const published = await call(files, "read_design", { link: await copied(line([named])) });
      expect(published.answer.diagnostics?.[0]?.docs).toBe(
        "https://ui.wei-dev.com/docs/diagnostics#wui103",
      );
      const none = await call(open, "read_design", { link: await copied(line([])) });
      expect(none.answer.diagnostics).toEqual([]);
      expect(none.answer.note).toBeUndefined();
    });

    it("gives null for another revision's list, saying so and what to do", async () => {
      const { answer, error } = await call(open, "read_design", {
        link: await copied(line([named], "0123456789abcdef")),
      });
      expect(error).toBe(false);
      expect(answer.diagnostics).toBeNull();
      expect(answer.note).toContain("0123456789abcdef");
      expect(answer.note).toContain("no longer hold");
      expect(answer.note).toContain("open_in_composer");
      expect(answer.note).toContain("Copy for agent");
      // A link has no folder the Composer syncs.
      expect(answer.note).not.toContain("folder");
    });

    it("from a file, says too that the Composer's folder sync writes them back", async () => {
      const path = join(dir, "stale.json");
      writeFileSync(
        path,
        designJson(design, { revision: "0123456789abcdef", diagnostics: [named] }),
      );
      const stale = await call(files, "read_design", { file: path });
      expect(stale.answer.diagnostics).toBeNull();
      expect(stale.answer.note).toMatch(
        /no longer hold\. For current ones: open_in_composer.*; or, if the Composer syncs this file's folder, read_design again in ~1\.5 s\.$/,
      );
      writeFileSync(path, designJson(design));
      const none = await call(files, "read_design", { file: path });
      expect(none.answer.note).toMatch(
        /only once the Composer draws the design\. For them: open_in_composer.*; or, if the Composer syncs this file's folder, read_design again in ~1\.5 s\.$/,
      );
      const linked = await call(open, "read_design", { link: await linkOf(designJson(design)) });
      expect(linked.answer.note).toContain("only once the Composer draws");
      expect(linked.answer.note).not.toContain("folder");
    });

    it("gives null when the Composer did not check, none were given, or the line is broken", async () => {
      const cases: [string, string][] = [
        [await copied(line(null)), "did not check"],
        [await linkOf(designJson(design)), "only once the Composer draws"],
        [await copied(`{"revision":"${revision}","diagnostics":[`), "were not read (The line"],
        [await copied(line([{ ...named, code: "nope" }])), "is not a WUI code"],
      ];
      for (const [link, says] of cases) {
        const { answer, error } = await call(open, "read_design", { link });
        expect(error, says).toBe(false);
        expect(answer.ok, says).toBe(true);
        expect(answer.diagnostics, says).toBeNull();
        expect(answer.note, says).toContain(says);
        expect(answer.note, says).toContain("read_design");
      }
    });

    it("reads them from a design file, and keeps the design when the field is broken", async () => {
      const path = join(dir, "checked.json");
      writeFileSync(path, designJson(design, { revision, diagnostics: [named] }));
      const read = await call(files, "read_design", { file: path });
      expect(read.answer.diagnostics).toMatchObject([{ code: "WUI103", nodeId: "close" }]);
      const broken = join(dir, "broken.json");
      writeFileSync(broken, JSON.stringify({ ...designFile(design), diagnostics: { revision } }));
      const kept = await call(files, "read_design", { file: broken });
      expect(kept.error).toBe(false);
      expect(kept.answer.name).toBe(design.name);
      expect(kept.answer.diagnostics).toBeNull();
      expect(kept.answer.note).toContain("were not read");
    });

    it("edit_design writes a file without them once the document changed", async () => {
      const path = join(dir, "checked.json");
      writeFileSync(path, designJson(design, { revision, diagnostics: [named] }));
      const edited = await call(files, "edit_design", {
        file: path,
        base: revision,
        commands: [insert("Divider", 0, "rule")],
      });
      expect(edited.error).toBe(false);
      expect(edited.answer.diagnostics).toBeUndefined();
      expect("diagnostics" in JSON.parse(readFileSync(path, "utf8"))).toBe(false);
      const after = await call(files, "read_design", { file: path });
      expect(after.answer.diagnostics).toBeNull();
      expect(after.answer.note).toContain("only once the Composer draws");
    });

    it("start_design keeps them in the file and the answer while the revision is theirs", async () => {
      const handoff = { revision, diagnostics: [named] };
      const saved = join(dir, "saved.json");
      const started = await call(files, "start_design", {
        link: await copied(line([named])),
        file: saved,
        name: "Renamed",
      });
      expect(started.error).toBe(false);
      expect(started.answer.diagnostics).toBeUndefined();
      expect(readFileSync(saved, "utf8")).toBe(designJson({ ...design, name: "Renamed" }, handoff));
      const read = await call(files, "read_design", { file: saved });
      expect(read.answer.diagnostics).toMatchObject([{ code: "WUI103", nodeId: "close" }]);
      const answered = await call(open, "start_design", { link: await copied(line(null)) });
      expect(answered.answer.document).toMatchObject({
        diagnostics: { revision, diagnostics: null },
      });
      for (const [given, file] of [
        [line([named], "0123456789abcdef"), "other.json"],
        [`{"revision":"${revision}","diagnostics":[`, "broken.json"],
        ["", "none.json"],
      ] as const) {
        const path = join(dir, file);
        const result = await call(files, "start_design", { link: await copied(given), file: path });
        expect(result.error, file).toBe(false);
        expect(readFileSync(path, "utf8"), file).toBe(designJson(design));
      }
    });

    it("reading part of the design gives only its nodes' diagnostics, and how many in all", async () => {
      const document = {
        ...createDocument("en", "blank"),
        nodes: [
          { id: "root", component: "Stack", children: ["a", "b"] },
          { id: "a", component: "Stack", children: ["a1"] },
          { id: "a1", component: "Button", children: "Go" },
          { id: "b", component: "Button", children: "Stop" },
        ],
      } as Document;
      const of = revisionOf(document);
      const list = ["a", "a1", "b"].map((nodeId) => ({ ...named, nodeId }));
      const path = join(dir, "parts.json");
      writeFileSync(
        path,
        designJson({ name: "Parts", document }, { revision: of, diagnostics: list }),
      );
      const ids = (answer: Answer) => answer.diagnostics?.map((each) => each.nodeId);
      const whole = await call(files, "read_design", { file: path });
      expect(ids(whole.answer)).toEqual(["a", "a1", "b"]);
      expect(whole.answer.diagnosticsTotal).toBeUndefined();
      const branch = await call(files, "read_design", { file: path, id: "a" });
      expect(ids(branch.answer)).toEqual(["a", "a1"]);
      expect(branch.answer.diagnosticsTotal).toBe(3);
      const cut = await call(files, "read_design", { file: path, id: "a", depth: 0 });
      expect(cut.answer.cut).toEqual(["a"]);
      expect(ids(cut.answer)).toEqual(["a"]);
      expect(cut.answer.diagnosticsTotal).toBe(3);
      const top = await call(files, "read_design", { file: path, depth: 0 });
      expect(ids(top.answer)).toEqual([]);
      expect(top.answer.diagnosticsTotal).toBe(3);
      const leaf = await call(files, "read_design", { file: path, id: "b" });
      expect(ids(leaf.answer)).toEqual(["b"]);
      expect(leaf.answer.diagnosticsTotal).toBe(3);
    });

    it("the writing tools' descriptions say how to get them again", async () => {
      const { tools } = await files.listTools();
      for (const name of ["edit_design", "start_design"])
        expect(tools.find((tool) => tool.name === name)?.description, name).toContain(
          "Copy for agent, then read_design",
        );
      expect(tools.find((tool) => tool.name === "read_design")?.description).toContain(
        "`diagnostics`",
      );
    });
  });

  it("refuses to write into a folder that does not exist, as a tool refusal, making nothing", async () => {
    const path = join(dir, "missing", "page.json");
    for (const [tool, args] of [
      ["edit_design", { file: path, commands: [insert("Divider", 0, "rule")] }],
      ["start_design", { file: path }],
    ] as const) {
      const { answer, error } = await call(files, tool, args);
      expect(error, tool).toBe(true);
      expect(answer.ok, tool).toBe(false);
      expect(answer.issues?.[0], tool).toMatchObject({
        path: "file",
        message: expect.stringContaining("ENOENT"),
        hint: expect.stringContaining("folder does not exist"),
      });
    }
    expect(readdirSync(dir)).toEqual([]);
  });
});
