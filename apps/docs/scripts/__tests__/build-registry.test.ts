import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { publicModule } from "@weiui/core/distribution";
import { describe, expect, it } from "vitest";
import { buildRegistry } from "../build-registry";
import type { RegistryComponentSchema } from "../registry-schema";

describe("buildRegistry", () => {
  it("emits a JSON file per component with filled props + examples", () => {
    const dir = mkdtempSync(join(tmpdir(), "wui-reg-"));
    buildRegistry({ outDir: dir });
    const buttonPath = join(dir, "Button.json");
    expect(existsSync(buttonPath)).toBe(true);
    const button = JSON.parse(readFileSync(buttonPath, "utf-8")) as RegistryComponentSchema;
    expect(button.name).toBe("Button");
    // The files are published with the public names (`@weiui/core/distribution`).
    expect(button.importPath).toBe(publicModule("@weiui/react"));
    expect(button.props.length).toBeGreaterThan(3);
    rmSync(dir, { recursive: true, force: true });
  });

  it("emits index.json listing all components", () => {
    const dir = mkdtempSync(join(tmpdir(), "wui-reg-"));
    buildRegistry({ outDir: dir });
    const index = JSON.parse(readFileSync(join(dir, "index.json"), "utf-8")) as {
      components: Array<{ name: string }>;
    };
    expect(index.components.length).toBeGreaterThanOrEqual(60);
    rmSync(dir, { recursive: true, force: true });
  });

  it("marks heavy components with subpathImport", () => {
    const dir = mkdtempSync(join(tmpdir(), "wui-reg-"));
    buildRegistry({ outDir: dir });
    const editor = JSON.parse(
      readFileSync(join(dir, "Editor.json"), "utf-8"),
    ) as RegistryComponentSchema;
    expect(editor.subpathImport).toBe(publicModule("@weiui/react/editor"));
    rmSync(dir, { recursive: true, force: true });
  });

  it("covers components the React folder lacks, from Core's registry and the docs page", () => {
    const dir = mkdtempSync(join(tmpdir(), "wui-reg-"));
    buildRegistry({ outDir: dir });
    const select = JSON.parse(
      readFileSync(join(dir, "Select.json"), "utf-8"),
    ) as RegistryComponentSchema;
    expect(select.compound).toContain("SelectTrigger");
    expect(select.examples[0]?.code).toContain("<Select ");
    expect(select.accessibility.join(" ")).toContain("Keyboard");
    expect(select.docs).toBe("/docs/components/form#select");
    rmSync(dir, { recursive: true, force: true });
  });

  it("takes a grouped page's purpose from the component's own section", () => {
    const dir = mkdtempSync(join(tmpdir(), "wui-reg-"));
    buildRegistry({ outDir: dir });
    const dialog = JSON.parse(
      readFileSync(join(dir, "Dialog.json"), "utf-8"),
    ) as RegistryComponentSchema;
    expect(dialog.description).toMatch(/^A modal overlay that traps focus/);
    const tabs = JSON.parse(
      readFileSync(join(dir, "Tabs.json"), "utf-8"),
    ) as RegistryComponentSchema;
    expect(tabs.accessibility.some((line) => line.includes("Home / End"))).toBe(true);
    rmSync(dir, { recursive: true, force: true });
  });

  it("holds no fact the specification has: no spec option is repeated in props", () => {
    const dir = mkdtempSync(join(tmpdir(), "wui-reg-"));
    buildRegistry({ outDir: dir });
    const dialog = JSON.parse(
      readFileSync(join(dir, "Dialog.json"), "utf-8"),
    ) as RegistryComponentSchema;
    expect(dialog.props.map((p) => p.name)).not.toContain("modal");
    expect(Object.keys(dialog)).not.toContain("runtime");
    rmSync(dir, { recursive: true, force: true });
  });

  it("lists every name a consumer may import in index.json", () => {
    const dir = mkdtempSync(join(tmpdir(), "wui-reg-"));
    buildRegistry({ outDir: dir });
    const index = JSON.parse(readFileSync(join(dir, "index.json"), "utf-8")) as {
      components: Array<{ name: string; exports?: string[] }>;
    };
    const stepper = index.components.find((c) => c.name === "Stepper");
    expect(stepper?.exports).toEqual(expect.arrayContaining(["Stepper", "Step", "StepSeparator"]));
    rmSync(dir, { recursive: true, force: true });
  });

  it("reads off the blueprints which parts a component renders around its content", () => {
    const dir = mkdtempSync(join(tmpdir(), "wui-reg-"));
    buildRegistry({ outDir: dir });
    const record = (name: string) =>
      JSON.parse(readFileSync(join(dir, `${name}.json`), "utf-8")) as RegistryComponentSchema;
    expect(record("SpeedDial").childrenIn).toEqual({ SpeedDial: ["SpeedDialMenu"] });
    expect(record("Tabs").childrenIn).toBeUndefined();
    // A component whose folder is named for its parts' prefix has its own record, not the folder's.
    expect(record("Stepper").compound).toEqual(["Step", "StepSeparator"]);
    expect(existsSync(join(dir, "Step.json"))).toBe(false);
    rmSync(dir, { recursive: true, force: true });
  });

  it("writes the same bytes twice, and leaves an unchanged file untouched", () => {
    const dir = mkdtempSync(join(tmpdir(), "wui-reg-"));
    const first = buildRegistry({ outDir: dir });
    const files = readdirSync(dir).sort();
    const before = new Map(files.map((f) => [f, readFileSync(join(dir, f), "utf-8")]));
    const stamps = new Map(files.map((f) => [f, statSync(join(dir, f)).mtimeMs]));
    const second = buildRegistry({ outDir: dir });
    expect(second.generatedAt).toBe(first.generatedAt);
    expect(first.generatedAt).toMatch(/^sha256-[0-9a-f]{16}$/);
    // No temporary file is left, and nothing is rewritten.
    expect(readdirSync(dir).sort()).toEqual(files);
    for (const f of files) {
      expect(readFileSync(join(dir, f), "utf-8")).toBe(before.get(f));
      expect(statSync(join(dir, f)).mtimeMs).toBe(stamps.get(f));
    }
    rmSync(dir, { recursive: true, force: true });
  });
});
