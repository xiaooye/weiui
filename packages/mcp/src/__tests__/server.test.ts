import { join } from "node:path";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { cliPackageName, packageName } from "../package-name.js";
import { createServer } from "../server.js";

const registryDir = join(process.cwd(), "..", "..", "apps", "docs", "public", "registry");
let client: Client;

beforeAll(async () => {
  const server = createServer({ registryDir });
  const [clientSide, serverSide] = InMemoryTransport.createLinkedPair();
  client = new Client({ name: "test", version: "0" });
  await Promise.all([server.connect(serverSide), client.connect(clientSide)]);
});
afterAll(async () => {
  await client.close();
});

/** Calls a tool and returns its text and whether it reported an error. */
async function call(name: string, args: Record<string, unknown> = {}) {
  try {
    const result = await client.callTool({ name, arguments: args });
    const content = result.content as Array<{ type: string; text: string }>;
    return { text: content.map((part) => part.text).join("\n"), error: result.isError === true };
  } catch (error) {
    // Argument validation is a protocol error: the message still reaches the agent.
    return { text: (error as Error).message, error: true };
  }
}

describe("server declaration", () => {
  it("lists every tool with a description that says when to call it", async () => {
    const { tools } = await client.listTools();
    expect(tools.map((tool) => tool.name).sort()).toEqual([
      "check_usage",
      "describe_design",
      "edit_design",
      "export_design",
      "get_component",
      "get_diagnostic",
      "get_example",
      "get_migration",
      "get_tokens",
      "list_components",
      "open_in_composer",
      "read_design",
      "search_components",
      "start_design",
    ]);
    for (const tool of tools) {
      expect(tool.description, tool.name).toMatch(/\b(Call|call|Find)\b/);
      expect(tool.annotations?.readOnlyHint, tool.name).toBe(true);
    }
  });

  it("declares tools and resources, and no prompts it cannot back with a verified example", () => {
    const capabilities = client.getServerCapabilities();
    expect(capabilities?.tools).toBeDefined();
    expect(capabilities?.resources).toBeDefined();
    expect(capabilities?.prompts).toBeUndefined();
    expect(client.getInstructions()).toMatch(/get_component/);
  });
});

describe("list_components", () => {
  it("answers in a stable layout: count line, header, one row per component", async () => {
    const { text, error } = await call("list_components", { category: "overlay" });
    expect(error).toBe(false);
    const lines = text.split("\n");
    expect(lines[0]).toMatch(/^\d+ components \(category=overlay\)$/);
    expect(lines[1]).toBe("name | category | stability | runtimes");
    expect(lines).toContain("Dialog | overlay | stable | react,vue,svelte,elements");
  });

  it("filters by runtime and by stability", async () => {
    const all = await call("list_components");
    const svelte = await call("list_components", { runtime: "svelte" });
    const preview = await call("list_components", { stability: "preview" });
    const count = (text: string) => Number(text.split(" ")[0]);
    expect(count(svelte.text)).toBeGreaterThan(0);
    expect(count(svelte.text)).toBeLessThan(count(all.text));
    expect(preview.text).toMatch(/\| preview \|/);
    expect(preview.text).not.toMatch(/\| stable \|/);
  });

  it("rejects an unknown category with the valid ones", async () => {
    const { text, error } = await call("list_components", { category: "nope" });
    expect(error).toBe(true);
    expect(text).toMatch(/Unknown category: nope\. Categories: .*overlay/);
  });

  it("rejects an unknown runtime", async () => {
    const { error, text } = await call("list_components", { runtime: "angular" });
    expect(error).toBe(true);
    expect(text).toMatch(/react/);
  });
});

describe("search_components", () => {
  it("finds a component by what another library calls it", async () => {
    const { text } = await call("search_components", { query: "dialog" });
    expect(text).toMatch(/^\d+ matches for "dialog", best first\nDialog \| overlay \|/);
  });

  it("says what to try when nothing matches", async () => {
    const { text, error } = await call("search_components", { query: "zzzzqq" });
    expect(error).toBe(false);
    expect(text).toMatch(/No component matches "zzzzqq"\. Try/);
  });

  it("requires a query", async () => {
    expect((await call("search_components", {})).error).toBe(true);
  });
});

describe("get_component", () => {
  it("describes a component by any case", async () => {
    const { text, error } = await call("get_component", { name: "dialog" });
    expect(error).toBe(false);
    expect(text).toMatch(/^# Dialog\n/);
    expect(text).toContain("parts:");
  });

  it("names the nearest components for an unknown one", async () => {
    const { text, error } = await call("get_component", { name: "Dialgo" });
    expect(error).toBe(true);
    expect(text).toMatch(/Unknown component: Dialgo\. Did you mean Dialog\?/);
  });

  it("imports the AI components from their own entry, not the main barrel", async () => {
    const { text } = await call("get_component", { name: "Confirmation" });
    expect(text).toContain(`from "${packageName}/react/ai";`);
  });

  it("maps another library's name to WeiUI's", async () => {
    const { text } = await call("get_component", { name: "Modal" });
    expect(text).toMatch(/Did you mean Dialog\?/);
  });
});

describe("get_example", () => {
  it("returns labelled code in a fence", async () => {
    const { text, error } = await call("get_example", { name: "Button" });
    expect(error).toBe(false);
    expect(text).toMatch(/^Button \| .+\n```tsx\n[\s\S]+\n```$/);
    expect(text).not.toContain("\r");
  });

  it("gives a runtime's example", async () => {
    const { text } = await call("get_example", { name: "Button", runtime: "vue" });
    expect(text).toContain("<script setup");
  });

  it("rejects an unknown component with the nearest name", async () => {
    const { text, error } = await call("get_example", { name: "Buton" });
    expect(error).toBe(true);
    expect(text).toMatch(/Did you mean Button\?/);
  });

  it("lists the labels when the variant does not exist", async () => {
    const { text, error } = await call("get_example", { name: "Button", variant: "Nope" });
    expect(error).toBe(true);
    expect(text).toMatch(/no example labelled "Nope"\. Labels: Basic/);
  });
});

describe("check_usage", () => {
  const bad = `<Dialog open onOpenChange={setOpen}>\n  <DialogContent>Sure?</DialogContent>\n</Dialog>`;

  it("reports path:line, code and fix for a snippet", async () => {
    const { text } = await call("check_usage", { code: bad });
    expect(text).toMatch(/^\d+ issues?\nsnippet:2 WUI005 /);
    expect(text).toMatch(/\n {2}fix: /);
  });

  it("checks several files and keeps each file's lines", async () => {
    const { text } = await call("check_usage", {
      files: [
        { path: "src/a.tsx", code: bad },
        { path: "src/b.tsx", code: `<Button variant="solid">Save</Button>` },
        {
          path: "src/c.tsx",
          code: `import { Trash } from "@weiui/icons/react";\n\n<Button><Trash /></Button>`,
        },
      ],
    });
    expect(text).toContain("src/a.tsx:2 WUI005");
    expect(text).toContain("src/c.tsx:3 WUI004");
    expect(text).not.toContain("src/b.tsx");
  });

  it("says ok when the files are clean", async () => {
    const { text } = await call("check_usage", {
      files: [{ path: "a.tsx", code: `<Button variant="solid">Save</Button>` }],
    });
    expect(text).toBe("ok: no issues in 1 file");
  });

  it("asks for code or files when given neither", async () => {
    const { text, error } = await call("check_usage", {});
    expect(error).toBe(true);
    expect(text).toMatch(/Give `code`.*`files`/);
  });
});

describe("get_diagnostic", () => {
  it("explains a runtime code with its fix and docs", async () => {
    const { text } = await call("get_diagnostic", { code: "wui102" });
    expect(text).toMatch(/^WUI102 \(printed by the component in development/);
    expect(text).toMatch(/\nmeaning: .*dialog/i);
    expect(text).toMatch(/\nfix: .*DialogTitle/);
    expect(text).toContain("docs: /docs/diagnostics#wui102");
  });

  it("explains a usage rule", async () => {
    const { text } = await call("get_diagnostic", { code: "WUI007" });
    expect(text).toMatch(/found by check_usage/);
    expect(text).toMatch(/--wui-/);
  });

  it("names the near codes for an unknown one", async () => {
    const { text, error } = await call("get_diagnostic", { code: "WUI12" });
    expect(error).toBe(true);
    expect(text).toMatch(/Unknown code: WUI12\..*Codes: WUI001/);
  });
});

describe("get_migration", () => {
  it("maps an old name to the new one for every component that had it", async () => {
    const { text } = await call("get_migration", { old: "onChange" });
    expect(text).toMatch(/^\d+ renames for onChange\n/);
    expect(text).toContain("Slider: onChange -> onValueChange");
    expect(text).toContain("FileUpload: onChange -> onFilesChange");
  });

  it("limits to one component", async () => {
    const { text } = await call("get_migration", { old: "onChange", component: "FileUpload" });
    expect(text).toBe(
      `1 rename for onChange\nFileUpload: onChange -> onFilesChange\napply to a project: npx ${cliPackageName} migrate <paths> --write`,
    );
  });

  it("reads Component.name and members", async () => {
    expect((await call("get_migration", { old: "toast.error" })).text).toContain(
      "toast: toast.error -> toast.destructive",
    );
    expect((await call("get_migration", { old: "Tooltip.delay" })).text).toContain(
      "Tooltip: delay -> openDelay",
    );
  });

  it("says when a change is by hand", async () => {
    const { text } = await call("get_migration", { old: "placement" });
    expect(text).toContain("useFloatingMenu");
    expect(text).toContain("by hand");
  });

  it("says when there is no rename, and what to use instead", async () => {
    const { text, error } = await call("get_migration", { old: "Button" });
    expect(error).toBe(false);
    expect(text).toMatch(/No rename recorded for Button\./);
    expect(text).toMatch(/current component name/);
  });
});

describe("get_tokens", () => {
  it("lists the groups with the rules for using tokens", async () => {
    const { text, error } = await call("get_tokens");
    expect(error).toBe(false);
    expect(text).toMatch(/^token groups/);
    expect(text).toContain("- color (");
    expect(text).toMatch(/class `dark`/);
    expect(text).toMatch(/data-wui-density="compact"/);
  });

  it("gives CSS variables for a group or a prefix", async () => {
    const { text } = await call("get_tokens", { group: "color.primary" });
    expect(text).toMatch(/^color\.primary: \d+ tokens\n--wui-color-primary: oklch\(/);
    expect((await call("get_tokens", { group: "size" })).text).toContain("--wui-size-target: 44px");
  });

  it("lists the groups for an unknown one", async () => {
    const { text, error } = await call("get_tokens", { group: "colour" });
    expect(error).toBe(true);
    expect(text).toMatch(/No tokens under "colour"\. Groups: color/);
  });
});

describe("resources", () => {
  it("serves the bundled docs", async () => {
    const { resources } = await client.listResources();
    const uris = resources.map((resource) => resource.uri);
    expect(uris).toContain("weiui://docs/index");
    expect(uris).toContain("weiui://docs/diagnostics");
    expect(uris).toContain("weiui://docs/components/Dialog");
    const read = await client.readResource({ uri: "weiui://docs/components/Dialog" });
    const content = read.contents[0] as { text: string; mimeType: string };
    expect(content.mimeType).toBe("text/markdown");
    expect(content.text).toMatch(/^# Dialog\n/);
  });

  it("reads the migration table", async () => {
    const read = await client.readResource({ uri: "weiui://docs/migration" });
    expect((read.contents[0] as { text: string }).text).toContain("onValueChange");
  });

  it("fails clearly for a component with no page", async () => {
    await expect(client.readResource({ uri: "weiui://docs/components/Nope" })).rejects.toThrow(
      /No documentation for "Nope"/,
    );
  });
});
