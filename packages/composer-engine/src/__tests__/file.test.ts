import { describe, expect, it } from "vitest";
import { rules } from "../catalog.js";
import { createDocument, revisionOf } from "../document.js";
import {
  checkDesign,
  checkTheme,
  DESIGN_FORMAT,
  DESIGN_VERSION,
  type Design,
  designFile,
  designJson,
  MIGRATIONS,
  type Migration,
  parseDesign,
} from "../file.js";

const doc = createDocument("en");
const design: Design = { name: "Digest", theme: { brand: "#7c3aed", radius: 0.5 }, document: doc };

describe("design file", () => {
  it("writes { format, version, name, theme?, document } in that order", () => {
    const text = designJson(design);
    const file = JSON.parse(text);
    expect(Object.keys(file)).toEqual(["format", "version", "name", "theme", "document"]);
    expect(file.format).toBe(DESIGN_FORMAT);
    expect(file.version).toBe(DESIGN_VERSION);
    expect(text.endsWith("}\n")).toBe(true);
  });

  it("leaves theme out when the design has none", () => {
    expect("theme" in designFile({ name: "A", document: doc })).toBe(false);
  });

  it("reads back what it wrote, same revision", () => {
    const read = parseDesign(designJson(design));
    expect(read.issues).toEqual([]);
    expect(read.bare).toBeUndefined();
    expect(read.design?.name).toBe("Digest");
    expect(read.design?.theme).toEqual(design.theme);
    expect(revisionOf(read.design?.document ?? createDocument())).toBe(revisionOf(doc));
  });

  it("reads a bare GenUI document as a design with the name given", () => {
    const read = checkDesign(doc, { name: "Imported" });
    expect(read.bare).toBe(true);
    expect(read.design?.name).toBe("Imported");
    expect(read.design?.document).toEqual(doc);
    expect(checkDesign(doc).design?.name).toBe("Untitled");
  });

  it("refuses a newer version with a structured issue", () => {
    const file = { ...designFile(design), version: DESIGN_VERSION + 1 };
    const read = checkDesign(file);
    expect(read.design).toBeUndefined();
    expect(read.issues).toEqual([
      expect.objectContaining({
        code: "unsupported-version",
        path: "version",
        allowed: [DESIGN_VERSION],
      }),
    ]);
    expect(read.issues[0]?.message).toContain(`version ${DESIGN_VERSION + 1}`);
  });

  it.each([0, -1, 1.5, "1", null])("refuses version %s", (version) => {
    const read = checkDesign({ ...designFile(design), version });
    expect(read.issues[0]?.path).toBe("version");
  });

  it("refuses another format, an unknown key, a bad name, with every issue", () => {
    expect(checkDesign({ ...designFile(design), format: "figma" }).issues[0]).toMatchObject({
      path: "format",
      allowed: [DESIGN_FORMAT],
    });
    const read = checkDesign({ ...designFile(design), name: " ", extra: 1 });
    expect(read.issues.map((issue) => issue.path).sort()).toEqual(["extra", "name"]);
  });

  it("prefixes the document's own issues with document.", () => {
    const read = checkDesign({ ...designFile(design), document: { ...doc, root: "nowhere" } });
    expect(read.design).toBeUndefined();
    expect(read.issues.length).toBeGreaterThan(0);
    for (const issue of read.issues) expect(issue.path.startsWith("document")).toBe(true);
  });

  it("has no migrations yet: version 1 is the first", () => {
    expect(MIGRATIONS).toEqual([]);
    expect(DESIGN_VERSION).toBe(1);
  });

  it("runs injected migration steps in order, from the file's version to the current one", () => {
    const seen: number[] = [];
    const steps: Migration[] = [
      (file) => {
        seen.push(file.version as number);
        const { title, ...rest } = file;
        return { ...rest, name: title };
      },
      (file) => {
        seen.push(file.version as number);
        return { ...file, name: `${file.name as string} (migrated)` };
      },
    ];
    const old = { format: DESIGN_FORMAT, version: 1, title: "Old", document: doc };
    const read = checkDesign(old, { migrations: steps });
    expect(read.issues).toEqual([]);
    expect(seen).toEqual([1, 2]);
    expect(read.design?.name).toBe("Old (migrated)");
    // A version-2 file takes the second step only; version 3 is current; 4 is newer.
    seen.length = 0;
    expect(
      checkDesign(
        { format: DESIGN_FORMAT, version: 2, name: "Two", document: doc },
        { migrations: steps },
      ).design?.name,
    ).toBe("Two (migrated)");
    expect(seen).toEqual([2]);
    expect(
      checkDesign({ ...designFile(design), version: 3 }, { migrations: steps }).issues,
    ).toEqual([]);
    expect(
      checkDesign({ ...designFile(design), version: 4 }, { migrations: steps }).issues[0]?.code,
    ).toBe("unsupported-version");
  });

  it("does not change its input, even through a migration", () => {
    const old = { format: DESIGN_FORMAT, version: 1, name: "A", document: doc };
    const copy = structuredClone(old);
    checkDesign(old, { migrations: [(file) => ({ ...file, name: "B" })] });
    parseDesign("{ not json");
    expect(old).toEqual(copy);
  });

  it("says what is wrong with text that is not JSON or too long, and never throws", () => {
    expect(parseDesign("{").issues[0]?.message).toMatch(/^Not JSON/);
    expect(parseDesign(" ".repeat(10_000_000)).issues[0]?.message).toMatch(/longer than/);
    expect(parseDesign("42").design).toBeUndefined();
    expect(parseDesign("null").issues.length).toBeGreaterThan(0);
  });
});

describe("checkTheme", () => {
  it("accepts createTheme's input", () => {
    expect(
      checkTheme({
        brand: "oklch(0.6 0.2 260)",
        neutral: "#888",
        radius: 0,
        density: "compact",
        fonts: { sans: "Inter, sans-serif", mono: "monospace", display: "serif" },
      }),
    ).toEqual([]);
  });

  it("names each wrong field", () => {
    const issues = checkTheme({ radius: "2", density: "roomy", fonts: { serif: "x" }, color: 1 });
    expect(issues.map((issue) => issue.path).sort()).toEqual([
      "theme.brand",
      "theme.color",
      "theme.density",
      "theme.fonts.serif",
      "theme.radius",
    ]);
    expect(issues.find((issue) => issue.path === "theme.density")?.allowed).toEqual([
      "compact",
      "comfortable",
      "spacious",
    ]);
    expect(checkTheme("red")).toHaveLength(1);
  });

  it("refuses a design whose theme is wrong", () => {
    expect(checkDesign({ ...designFile(design), theme: { brand: 3 } }).issues[0]?.path).toBe(
      "theme.brand",
    );
  });
});

describe("diagnostics in a design file", () => {
  const revision = revisionOf(doc);
  const entry = {
    code: "WUI104",
    nodeId: "email",
    component: "Input",
    part: "root",
    message: "The input has no label. Give it one.",
    docs: "/zh/docs/diagnostics#wui104",
  };

  it("writes them last, only when given, and reads them back", () => {
    expect("diagnostics" in designFile(design)).toBe(false);
    const handoff = { revision, diagnostics: [entry] };
    const text = designJson(design, handoff);
    expect(Object.keys(JSON.parse(text)).at(-1)).toBe("diagnostics");
    const read = parseDesign(text);
    expect(read.issues).toEqual([]);
    expect(read.design).toEqual(design);
    expect(read.diagnostics).toEqual({ ok: true, handoff });
  });

  it("reads a file without them as before, with no diagnostics key", () => {
    const read = parseDesign(designJson(design));
    expect(read.design).toEqual(design);
    expect("diagnostics" in read).toBe(false);
  });

  it("keeps the design when the field is broken, saying why it was not read", () => {
    for (const diagnostics of [
      "none",
      null,
      { revision, diagnostics: "x" },
      { revision, diagnostics: [{ ...entry, code: "E1" }] },
    ]) {
      const read = checkDesign({ ...designFile(design), diagnostics });
      expect(read.design, JSON.stringify(diagnostics)).toEqual(design);
      expect(read.issues).toEqual([]);
      expect(read.diagnostics).toMatchObject({ ok: false, reason: "shape" });
    }
  });

  it("holds the design to its own limit, the diagnostics to theirs", () => {
    const limit = rules.limits.maxDocumentChars;
    /** The design file's text with `spaces` more white space before its last brace. */
    const padded = (spaces: number, diagnostics?: unknown) => {
      const text = JSON.stringify({ ...designFile(design), diagnostics });
      return `${text.slice(0, -1)}${" ".repeat(spaces)}}`;
    };
    const many = Array.from({ length: 1500 }, (_, index) => ({ ...entry, nodeId: `n${index}` }));
    const near = padded(limit - 2000, { revision, diagnostics: many });
    expect(near.length).toBeGreaterThan(limit + 100_000);
    const read = parseDesign(near);
    expect(read.design).toEqual(design);
    expect(read.diagnostics).toMatchObject({ ok: true, handoff: { diagnostics: many } });
    for (const over of [padded(limit + 5000), padded(limit + 5000, { revision, diagnostics: [] })])
      expect(parseDesign(over).issues[0]?.message).toMatch(/longer than/);
  });

  it("still refuses a key a design file does not have", () => {
    const read = checkDesign({ ...designFile(design), diagnostic: [] });
    expect(read.design).toBeUndefined();
    expect(read.issues[0]).toMatchObject({ path: "diagnostic" });
  });
});
