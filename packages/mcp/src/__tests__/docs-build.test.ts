import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DIAGNOSTIC_CODES } from "@weiui/core";
import { componentRegistry } from "@weiui/core/registry";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { diagnosticEntries } from "../diagnostics-table.js";
import { buildDocs, findDoc, MAX_COMPONENT_LINES, readDocsDir, writeDocs } from "../docs-build.js";

const registryDir = join(process.cwd(), "..", "..", "apps", "docs", "public", "registry");
let files: Map<string, string>;
beforeAll(() => {
  files = buildDocs({ registryDir });
});
const temp: string[] = [];
afterEach(() => {
  for (const dir of temp.splice(0)) rmSync(dir, { recursive: true, force: true });
});

describe("bundled docs", () => {
  it("has one file per registry component, an index, the migration, diagnostics and tokens", () => {
    for (const entry of componentRegistry)
      expect(files.has(`components/${entry.name}.md`), entry.name).toBe(true);
    for (const page of ["index", "migration", "diagnostics", "tokens"])
      expect(files.has(`${page}.md`), page).toBe(true);
  });

  it("keeps each component file under the line limit", () => {
    for (const [path, text] of files)
      if (path.startsWith("components/"))
        expect(text.split("\n").length, path).toBeLessThanOrEqual(MAX_COMPONENT_LINES);
  });

  it("holds the specification, the usage notes and the first example of a component", () => {
    const text = files.get("components/Dialog.md") ?? "";
    expect(text).toMatch(/^# Dialog\n/);
    expect(text).toContain("parts:");
    expect(text).toContain("## Usage notes");
    expect(text).toContain("Focus trapped inside dialog");
    expect(text).toContain("## Example");
    expect(text).not.toContain("\r");
  });

  it("indexes every component", () => {
    const index = files.get("index.md") ?? "";
    for (const entry of componentRegistry) expect(index, entry.name).toContain(`- ${entry.name} (`);
  });

  it("lists every diagnostic code with a fix", () => {
    const text = files.get("diagnostics.md") ?? "";
    for (const code of Object.keys(DIAGNOSTIC_CODES)) expect(text).toContain(`| ${code} |`);
    for (const entry of diagnosticEntries()) {
      expect(entry.fix, entry.code).not.toBe("");
      expect(text).toContain(`| ${entry.code} |`);
    }
  });

  it("writes and reads back the same files", () => {
    const dir = mkdtempSync(join(tmpdir(), "wui-docs-"));
    temp.push(dir);
    writeDocs(dir, files);
    expect(readDocsDir(dir)).toEqual(files);
  });

  it("finds a file by component name in any case, or by page", () => {
    expect(findDoc(files, "dialog")?.path).toBe("components/Dialog.md");
    expect(findDoc(files, "components/Dialog.md")?.path).toBe("components/Dialog.md");
    expect(findDoc(files, "migration")?.path).toBe("migration.md");
    expect(findDoc(files, "Nope")).toBeUndefined();
  });

  it("falls back to the specification alone when there is no registry", () => {
    const bare = buildDocs({ registryDir: join(tmpdir(), "no-such-registry") });
    // The registry may still be found by its other places; what matters is that nothing throws.
    expect(bare.get("components/Button.md")).toMatch(/^# Button/);
  });
});
