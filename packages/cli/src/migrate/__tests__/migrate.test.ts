import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";
import { afterEach, describe, expect, it } from "vitest";
import { migrateCommand } from "../../commands/migrate";
import { packageName } from "../../package-name";
import { migrateMarkdown, migrateSource } from "../migrate";
import { optionRenames, propRenames, renamePackage } from "../renames";

const fixtures = join(dirname(fileURLToPath(import.meta.url)), "fixtures");
const fixture = (name: string) => readFileSync(join(fixtures, `${name}.txt`), "utf8");

describe("weiui migrate: props", () => {
  const result = migrateSource(ts, "page.tsx", fixture("props.before.tsx"));

  it("renames the props of WeiUI components, and nothing else", () => {
    expect(result.output).toBe(fixture("props.after.tsx"));
  });

  it("says what it could not rewrite, with the line", () => {
    const notes = result.unsafe.map((note) => `${note.line}: ${note.message}`);
    expect(notes).toEqual([
      "10: <Slider onRangeChange>: `onValueChange` is already given; merge the two by hand",
      "17: <TimelineItem color={…}>: the value `danger` is now `destructive`",
      "18: <Rating {...spread}>: rename by hand what the spread may carry (onChange)",
      "19: <Transfer onChange>: use `onTargetValuesChange(values, { source, target })`: the lists are its second argument",
    ]);
  });

  it("lists each rewrite with its line", () => {
    expect(result.changes).toContainEqual({
      line: 8,
      message: "<Slider> onChange → onValueChange",
    });
    expect(result.changes).toContainEqual({
      line: 20,
      message: "toast.error → toast.destructive",
    });
  });

  it("leaves the import paths alone without --package-names", () => {
    expect(result.output).toContain('from "@weiui/react"');
  });
});

describe("weiui migrate: hook and controller options", () => {
  const result = migrateSource(ts, "pieces.ts", fixture("options.before.ts"));

  it("renames options in the object given to a hook or a factory, shorthand included", () => {
    expect(result.output).toBe(fixture("options.after.ts"));
  });

  it("reports options passed as a value or through a spread", () => {
    expect(result.unsafe.map((note) => note.line)).toEqual([9, 10]);
    expect(result.unsafe[0]?.message).toMatch(/^useInputOTP\(options\)/);
    expect(result.unsafe[1]?.message).toMatch(/^useTooltip\(\{ \.\.\.spread \}\)/);
  });
});

describe("weiui migrate: package names", () => {
  it("moves every @weiui/<pkg> path to @wx-dev/ui/<pkg>, keeping the quotes", () => {
    const result = migrateSource(ts, "entry.tsx", fixture("packages.before.tsx"), {
      packageNames: true,
    });
    expect(result.output).toBe(fixture("packages.after.tsx"));
  });

  it("maps every package to a subpath", () => {
    expect(renamePackage("@weiui/react")).toBe(`${packageName}/react`);
    expect(renamePackage("@weiui/react/headless")).toBe(`${packageName}/react/headless`);
    expect(renamePackage("@weiui/svelte")).toBe(`${packageName}/svelte`);
    expect(renamePackage("@weiui/mcp")).toBe(`${packageName}-mcp`);
    expect(renamePackage("@weiui/docs")).toBeUndefined();
    expect(renamePackage("react")).toBeUndefined();
  });

  it("renames props of components imported under the new package name too", () => {
    const result = migrateSource(
      ts,
      "page.tsx",
      'import { Tooltip } from "@wx-dev/ui/react";\nexport const x = <Tooltip delay={1} />;\n',
    );
    expect(result.output).toContain("<Tooltip openDelay={1} />");
  });
});

describe("weiui migrate: Markdown pages", () => {
  it("rewrites code fences and code strings as snippets, and leaves prose alone", () => {
    const page = [
      'import { Demo } from "./demo";',
      "",
      "Use `onChange` to hear of it.",
      "",
      "```tsx",
      "<Rating value={2} onChange={setValue} />",
      "```",
      "",
      "<Preview code={`<Tooltip delay={200}>x</Tooltip>`}>",
      "  <Demo />",
      "</Preview>",
      "",
    ].join("\n");
    const result = migrateMarkdown(ts, "page.mdx", page);
    expect(result.output).toContain("<Rating value={2} onValueChange={setValue} />");
    expect(result.output).toContain("<Tooltip openDelay={200}>x</Tooltip>");
    expect(result.output).toContain("Use `onChange` to hear of it.");
    expect(result.changes.map((note) => note.line)).toEqual([6, 9]);
  });
});

describe("weiui migrate: the command", () => {
  let dir: string | undefined;
  afterEach(() => {
    if (dir) rmSync(dir, { recursive: true, force: true });
    dir = undefined;
  });

  it("is a dry run by default, writes with --write, and skips node_modules", () => {
    dir = mkdtempSync(join(tmpdir(), "weiui-migrate-"));
    mkdirSync(join(dir, "src"));
    mkdirSync(join(dir, "node_modules"));
    const source =
      'import { Rating } from "@weiui/react";\nexport const r = <Rating onChange={f} />;\n';
    writeFileSync(join(dir, "src", "a.tsx"), source);
    writeFileSync(join(dir, "node_modules", "b.tsx"), source);

    const dry = migrateCommand(["."], { cwd: dir });
    expect(dry).toContain("src/a.tsx:2  <Rating> onChange → onValueChange");
    expect(dry).toContain("Would rewrite 1 name(s) in 1 file(s).");
    expect(readFileSync(join(dir, "src", "a.tsx"), "utf8")).toBe(source);

    const written = migrateCommand(["src"], { cwd: dir, write: true, packageNames: true });
    expect(written).toContain("Rewrote 2 name(s) in 1 file(s).");
    expect(readFileSync(join(dir, "src", "a.tsx"), "utf8")).toBe(
      'import { Rating } from "@wx-dev/ui/react";\nexport const r = <Rating onValueChange={f} />;\n',
    );
    expect(readFileSync(join(dir, "node_modules", "b.tsx"), "utf8")).toBe(source);
  });
});

describe("the rename table", () => {
  it("renames each prop of a component once", () => {
    const keys = propRenames.map((entry) => `${entry.component}.${entry.from}`);
    expect(new Set(keys).size).toBe(keys.length);
    const options = optionRenames.map((entry) => `${entry.callee}.${entry.from}`);
    expect(new Set(options).size).toBe(options.length);
  });

  it("is written out in MIGRATION.md", () => {
    const doc = readFileSync(
      join(fixtures, "..", "..", "..", "..", "..", "..", "MIGRATION.md"),
      "utf8",
    );
    for (const { component, from, to } of propRenames)
      expect(doc, `${component} ${from}`).toMatch(
        new RegExp(`\\|\\s*\`${component}\`\\s*\\|[^\\n]*\`${from}\`[^\\n]*\\|[^\\n]*\`${to}\``),
      );
    for (const { callee, from, to } of optionRenames)
      expect(doc, `${callee} ${from}`).toMatch(
        new RegExp(`\`${callee}\`[^\\n]*\\|\\s*\`${from}\`\\s*\\|\\s*\`${to}\`\\s*\\|`),
      );
  });
});
