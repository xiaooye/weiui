import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { createServer } from "@weiui/mcp";
import { componentFacts, partTag } from "@weiui/mcp/component-facts";
import { diagnosticEntries } from "@weiui/mcp/diagnostics";
import { lintCode } from "@weiui/mcp/lint";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import {
  compactBlock,
  KIT_RULES,
  KIT_TOOLS,
  kitExample,
  mainBlock,
  skillBody,
} from "../agent-kit/content.js";
import { describePlan, parseAgents, runAgentKit } from "../agent-kit/index.js";
import { END, GENERATED, START } from "../agent-kit/write.js";
import { runInit } from "../commands/init.js";
import { cliPackageName, packageName } from "../package-name.js";

beforeAll(() => {
  process.env.WEIUI_MCP_REGISTRY_DIR = join(
    process.cwd(),
    "..",
    "..",
    "apps",
    "docs",
    "public",
    "registry",
  );
});

const dirs: string[] = [];
function project(files: Record<string, string> = {}): string {
  const dir = mkdtempSync(join(tmpdir(), "wui-kit-"));
  dirs.push(dir);
  writeFileSync(
    join(dir, "package.json"),
    JSON.stringify({ dependencies: { react: "^19", "@weiui/react": "*" } }),
  );
  for (const [path, text] of Object.entries(files)) {
    mkdirSync(dirname(join(dir, path)), { recursive: true });
    writeFileSync(join(dir, path), text);
  }
  return dir;
}
afterEach(() => {
  for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});
const read = (dir: string, path: string) => readFileSync(join(dir, path), "utf8");
const lineCount = (text: string) => text.split("\n").length - 1;

const ALL_FILES = [
  "AGENTS.md",
  "CLAUDE.md",
  ".claude/skills/weiui/SKILL.md",
  ".claude/skills/weiui/references/rules.md",
  ".claude/skills/weiui/references/components.md",
  ".claude/skills/weiui/references/verify.md",
  ".claude/skills/weiui/references/ai-components.md",
  ".cursor/rules/weiui.mdc",
  ".github/copilot-instructions.md",
];

/**
 * The tools the MCP server registers, asked as a client asks (`initialize`, then `tools/list`),
 * over a transport of the test's own: the server's answer, not its source.
 */
async function registeredTools(): Promise<string[]> {
  const server = createServer();
  let reply: ((message: unknown) => void) | undefined;
  const transport = {
    onmessage: undefined as ((message: unknown) => void) | undefined,
    async start() {},
    async send(message: unknown) {
      reply?.(message);
    },
    async close() {},
  };
  await server.connect(transport);
  const ask = (id: number, method: string, params: Record<string, unknown>) =>
    new Promise<unknown>((resolve) => {
      reply = (message) => {
        if (typeof message === "object" && message !== null && "id" in message && message.id === id)
          resolve(message);
      };
      transport.onmessage?.({ jsonrpc: "2.0", id, method, params });
    });
  await ask(1, "initialize", {
    protocolVersion: "2025-06-18",
    capabilities: {},
    clientInfo: { name: "agent-kit-test", version: "0" },
  });
  transport.onmessage?.({ jsonrpc: "2.0", method: "notifications/initialized" });
  const listed = (await ask(2, "tools/list", {})) as {
    result?: { tools?: readonly { name: string }[] };
  };
  await server.close();
  return (listed.result?.tools ?? []).map((tool) => tool.name);
}

describe("agent kit content", () => {
  it("names every tool the MCP server registers, and no other, in every block", async () => {
    const registered = await registeredTools();
    expect(registered.length).toBeGreaterThan(0);
    const named = [...Object.keys(KIT_TOOLS.code), ...Object.keys(KIT_TOOLS.design)];
    expect([...named].sort()).toEqual([...registered].sort());
    for (const framework of ["react", "vue"] as const) {
      for (const block of [mainBlock(framework), compactBlock(framework), skillBody(framework)]) {
        for (const name of named) expect(block, name).toContain(`\`${name}\``);
      }
    }
  });

  it("keeps the main block under 120 lines", () => {
    for (const framework of ["react", "vue", "svelte", "elements"] as const)
      expect(lineCount(mainBlock(framework)), framework).toBeLessThan(120);
  });

  it("has ten rules, each naming codes that exist and components that exist", () => {
    expect(KIT_RULES).toHaveLength(10);
    const codes = new Set(diagnosticEntries().map((entry) => entry.code));
    for (const rule of KIT_RULES) {
      for (const code of rule.codes) expect(codes.has(code), `${rule.title} ${code}`).toBe(true);
      for (const name of rule.names) {
        const root = [...name.matchAll(/[A-Z][a-z]+/g)][0]?.[0] ?? name;
        const known =
          componentFacts(name) !== undefined ||
          [root].some((base) => {
            const facts = componentFacts(base);
            return facts?.partNames.some((part) => partTag(base, part) === name);
          });
        expect(known, `${rule.title}: ${name}`).toBe(true);
      }
    }
  });

  it("shows an example that the usage rules accept", () => {
    expect(lintCode(kitExample("react"))).toEqual([]);
  });

  it("does not show a React example for another runtime", () => {
    expect(mainBlock("vue")).not.toContain("```tsx");
    expect(mainBlock("vue")).toContain(`${packageName}/vue`);
  });

  it("names only the published packages and runs the CLI through its package", () => {
    for (const framework of ["react", "vue", "svelte", "elements"] as const) {
      expect(mainBlock(framework)).not.toMatch(/@weiui\/|npx weiui\s/);
      expect(mainBlock(framework)).toContain(`npx ${cliPackageName} docs`);
    }
  });
});

describe("weiui agent-kit", () => {
  it("writes every agent's file, each with the managed block", () => {
    const dir = project();
    const plan = runAgentKit(dir);
    expect(plan.map((file) => file.path).sort()).toEqual([...ALL_FILES].sort());
    expect(plan.every((file) => file.status === "created")).toBe(true);
    for (const path of [
      "AGENTS.md",
      "CLAUDE.md",
      ".cursor/rules/weiui.mdc",
      ".github/copilot-instructions.md",
    ]) {
      const text = read(dir, path);
      expect(text, path).toContain(START);
      expect(text, path).toContain(END);
    }
    expect(lineCount(read(dir, "AGENTS.md"))).toBeLessThanOrEqual(125);
    expect(lineCount(read(dir, "CLAUDE.md"))).toBeLessThan(45);
  });

  it("writes a skill with a description of when to use it, and references it points to", () => {
    const dir = project();
    runAgentKit(dir);
    const skill = read(dir, ".claude/skills/weiui/SKILL.md");
    expect(skill).toMatch(/^---\nname: weiui\ndescription: Use when building/);
    expect(skill.split("\n")[2]?.length).toBeLessThan(1024);
    for (const reference of ["rules", "components", "verify", "ai-components"]) {
      expect(skill).toContain(`references/${reference}.md`);
      expect(existsSync(join(dir, `.claude/skills/weiui/references/${reference}.md`))).toBe(true);
    }
    expect(read(dir, ".claude/skills/weiui/references/rules.md")).toContain("**WUI102**");
    expect(read(dir, ".claude/skills/weiui/references/verify.md")).toContain(
      "escape-closes-and-returns-focus",
    );
    expect(read(dir, ".claude/skills/weiui/references/components.md")).toContain("- Dialog (");
  });

  it("gives the Cursor rule a front matter that attaches it to component files", () => {
    const dir = project();
    runAgentKit(dir);
    expect(read(dir, ".cursor/rules/weiui.mdc")).toMatch(
      /^---\ndescription: .+\nglobs: \[.*\*\*\/\*\.tsx.*\]\nalwaysApply: false\n---\n/,
    );
  });

  it("is idempotent: a second run changes nothing", () => {
    const dir = project();
    runAgentKit(dir);
    const before = ALL_FILES.map((path) => read(dir, path));
    const plan = runAgentKit(dir);
    expect(plan.every((file) => file.status === "unchanged")).toBe(true);
    expect(ALL_FILES.map((path) => read(dir, path))).toEqual(before);
  });

  it("adds its block after the user's own text and keeps that text on every re-run", () => {
    const own = "# My project\n\nRun `make dev`.\n";
    const dir = project({ "AGENTS.md": own });
    expect(runAgentKit(dir, { agents: ["agents"] })[0]?.status).toBe("appended");
    expect(read(dir, "AGENTS.md").startsWith(own)).toBe(true);
    expect(read(dir, "AGENTS.md")).toContain(START);
    // The user adds text after the block, edits above it; a re-run leaves both alone.
    const edited = `${read(dir, "AGENTS.md").replace("Run `make dev`.", "Run `make dev` or `make test`.")}\n## Mine\n\nKeep tabs.\n`;
    writeFileSync(join(dir, "AGENTS.md"), edited);
    expect(runAgentKit(dir, { agents: ["agents"] })[0]?.status).toBe("unchanged");
    expect(read(dir, "AGENTS.md")).toBe(edited);
  });

  it("replaces only what is between the markers when the block is stale", () => {
    const dir = project({
      "CLAUDE.md": `before\n${START}\nold rules\n${END}\nafter\n`,
    });
    const [file] = runAgentKit(dir, { agents: ["claude"] });
    expect(file?.status).toBe("updated");
    const text = read(dir, "CLAUDE.md");
    expect(text.startsWith("before\n")).toBe(true);
    expect(text.endsWith(`${END}\nafter\n`)).toBe(true);
    expect(text).not.toContain("old rules");
  });

  it("keeps a file's line endings", () => {
    const dir = project({ "AGENTS.md": "# Mine\r\n\r\ntext\r\n" });
    runAgentKit(dir, { agents: ["agents"] });
    expect(read(dir, "AGENTS.md").replace(/\r\n/g, "")).not.toContain("\n");
  });

  it("leaves a file alone whose markers are broken", () => {
    const dir = project({ "AGENTS.md": `text\n${START}\nnever closed\n` });
    const [file] = runAgentKit(dir, { agents: ["agents"] });
    expect(file?.status).toBe("skipped");
    expect(read(dir, "AGENTS.md")).toBe(`text\n${START}\nnever closed\n`);
  });

  it("leaves a skill file the user wrote alone, and rewrites one it generated", () => {
    const dir = project({
      ".claude/skills/weiui/SKILL.md": "---\nname: weiui\n---\nMy own skill.\n",
    });
    const first = runAgentKit(dir, { agents: ["claude"] });
    expect(first.find((file) => file.path.endsWith("SKILL.md"))?.status).toBe("skipped");
    expect(read(dir, ".claude/skills/weiui/SKILL.md")).toContain("My own skill.");
    // Other references are ours and were created.
    expect(first.find((file) => file.path.endsWith("rules.md"))?.status).toBe("created");
    writeFileSync(join(dir, ".claude/skills/weiui/references/rules.md"), `${GENERATED}\nstale\n`);
    expect(
      runAgentKit(dir, { agents: ["claude"] }).find((file) => file.path.endsWith("rules.md"))
        ?.status,
    ).toBe("updated");
    expect(read(dir, ".claude/skills/weiui/references/rules.md")).toContain("WUI102");
  });

  it("writes only the agents asked for", () => {
    const dir = project();
    const plan = runAgentKit(dir, { agents: ["cursor", "copilot"] });
    expect(plan.map((file) => file.path)).toEqual([
      ".cursor/rules/weiui.mdc",
      ".github/copilot-instructions.md",
    ]);
    expect(existsSync(join(dir, "AGENTS.md"))).toBe(false);
  });

  it("writes nothing on a dry run, and says what it would do", () => {
    const dir = project({ "AGENTS.md": "mine\n" });
    const plan = runAgentKit(dir, { dryRun: true });
    expect(existsSync(join(dir, "CLAUDE.md"))).toBe(false);
    expect(read(dir, "AGENTS.md")).toBe("mine\n");
    const lines = describePlan(plan, true);
    expect(lines).toContain(
      `Would add a WeiUI block to AGENTS.md (${lineCount(plan[0]?.content ?? "")} lines)`,
    );
    expect(lines.some((line) => line.startsWith("Would create CLAUDE.md"))).toBe(true);
  });

  it("parses the agent list and rejects an unknown agent", () => {
    expect(parseAgents("agents, Claude")).toEqual(["agents", "claude"]);
    expect(parseAgents(undefined)).toBeUndefined();
    expect(() => parseAgents("windsurf")).toThrow(
      /Unknown agent "windsurf"\. Use: agents, claude, cursor, copilot/,
    );
  });

  it("needs a runtime it can detect", () => {
    const dir = mkdtempSync(join(tmpdir(), "wui-kit-"));
    dirs.push(dir);
    expect(() => runAgentKit(dir)).toThrow(/Could not detect/);
  });
});

describe("weiui init", () => {
  it("writes the config and the kit; a dry run writes neither", () => {
    const dry = project();
    const preview = runInit(dry, undefined, { dryRun: true });
    expect(preview.created).toBe(true);
    expect(preview.kit.length).toBe(ALL_FILES.length);
    expect(existsSync(join(dry, "weiui.config.json"))).toBe(false);
    expect(existsSync(join(dry, "AGENTS.md"))).toBe(false);

    const real = project();
    const result = runInit(real);
    expect(JSON.parse(read(real, "weiui.config.json")).framework).toBe("react");
    expect(result.kit.every((file) => file.status === "created")).toBe(true);
    expect(runInit(real).kit.every((file) => file.status === "unchanged")).toBe(true);
  });

  it("can leave the kit out or pick the agents", () => {
    const none = project();
    expect(runInit(none, undefined, { agentKit: false }).kit).toEqual([]);
    expect(existsSync(join(none, "AGENTS.md"))).toBe(false);
    const some = project();
    runInit(some, undefined, { agents: ["agents"] });
    expect(existsSync(join(some, "AGENTS.md"))).toBe(true);
    expect(existsSync(join(some, "CLAUDE.md"))).toBe(false);
  });

  it("reads the runtime from the config it wrote", () => {
    const dir = project();
    runInit(dir, "vue", { agentKit: false });
    runAgentKit(dir, { agents: ["agents"] });
    expect(read(dir, "AGENTS.md")).toContain(`${packageName}/vue`);
  });
});
