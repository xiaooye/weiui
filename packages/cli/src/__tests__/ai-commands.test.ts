import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import { checkUsageCommand } from "../commands/check-usage";
import { describeCommand } from "../commands/describe";
import { examplesCommand } from "../commands/examples";
import { listCommand } from "../commands/list";
import { packageName } from "../package-name";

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

describe("CLI AI commands", () => {
  it("describe outputs the compact description of a known component", async () => {
    const output = await describeCommand("Button");
    expect(output).toMatch(/^# Button\n/);
    expect(output).toContain(`import { Button } from "${packageName}/react";`);
    expect(output).toContain("parts:");
    expect(output).toContain("options:");
  });

  it("describe reads parts, roles and states from the specification", async () => {
    const output = await describeCommand("Select");
    expect(output).toContain("- trigger [combobox]: aria-expanded=false|true");
    expect(output).toContain("    - item [option]:");
    expect(output).toContain("- onValueChange?: (value: string) => void");
  });

  it("list outputs all components, newline-separated", async () => {
    const output = await listCommand({});
    const lines = output.trim().split("\n");
    expect(lines.length).toBeGreaterThanOrEqual(60);
    expect(lines).toContain("Button");
  });

  it("list --category=form filters", async () => {
    const output = await listCommand({ category: "form" });
    const lines = output.trim().split("\n");
    expect(lines).toContain("Button");
    expect(lines).not.toContain("BarChart");
  });

  it("examples outputs the first example code for a component", async () => {
    const output = await examplesCommand("Button", {});
    expect(output).toMatch(/<Button/);
  });
});

describe("check-usage", () => {
  it("flags a file with Tailwind utility leakage", async () => {
    const dir = mkdtempSync(join(tmpdir(), "wui-cli-"));
    const file = join(dir, "bad.tsx");
    writeFileSync(file, `<Button className="inline-flex items-center h-11">Hi</Button>`);
    const output = await checkUsageCommand(file);
    expect(output).toMatch(/tailwind/i);
    rmSync(dir, { recursive: true, force: true });
  });

  it("prints the rule code, line and fix for a spec-driven finding", async () => {
    const dir = mkdtempSync(join(tmpdir(), "wui-cli-"));
    const file = join(dir, "tabs.tsx");
    writeFileSync(file, `<Tabs value={tab}>\n  <TabsTrigger value="a">A</TabsTrigger>\n</Tabs>`);
    const output = await checkUsageCommand(file);
    expect(output).toMatch(/tabs\.tsx:1 WUI006 — .*onValueChange/);
    expect(output).toMatch(/tabs\.tsx:2 WUI003 — .*<TabsList>/);
    rmSync(dir, { recursive: true, force: true });
  });

  it("returns clean output when code is correct", async () => {
    const dir = mkdtempSync(join(tmpdir(), "wui-cli-"));
    const file = join(dir, "good.tsx");
    writeFileSync(file, `<Button variant="solid" size="md">Save</Button>`);
    const output = await checkUsageCommand(file);
    expect(output).toMatch(/No issues|0 warnings|✓/);
    rmSync(dir, { recursive: true, force: true });
  });
});
