// @vitest-environment node
/*
 * No user-visible English in React's sources: every string the library itself renders or announces
 * comes from Core's strings table (`@weiui/core`, `WeiStrings`) through `WeiUIProvider`. This reads
 * every non-test source with the TypeScript compiler and lists the string literals that land where
 * a user reads or hears them:
 *
 * - a label-like JSX attribute (`aria-label="Close"`, `placeholder="Search"`, `title="…"`),
 * - a label-like property in an object literal (`{ "aria-label": "Close" }`),
 * - a label-like prop's default value (`({ label = "Loading" })`),
 * - JSX text (`<span>Per page</span>`).
 *
 * Developer-facing text (diagnostics) is exempt, and so is text that has no letters (`+`, `…`).
 */
import ts from "typescript";
import { describe, expect, it } from "vitest";

// This package declares no Node types: the file system comes in untyped, as the test runner has it.
interface Entry {
  name: string;
  isDirectory(): boolean;
}
const { readdirSync, readFileSync } = (await import("node:fs" as string)) as {
  readdirSync(path: string, options: { withFileTypes: true }): Entry[];
  readFileSync(path: string, encoding: "utf8"): string;
};
const { join, relative } = (await import("node:path" as string)) as {
  join(...paths: string[]): string;
  relative(from: string, to: string): string;
};
const { fileURLToPath } = (await import("node:url" as string)) as {
  fileURLToPath(url: URL): string;
};

const src = fileURLToPath(new URL("../..", import.meta.url));

/** Prop and attribute names a user reads or hears. */
const LABEL_LIKE =
  /^(?:aria-(?:label|description|roledescription|valuetext|placeholder)|placeholder|title|alt|label|description|[a-z]\w*(?:Label|Text|Title|Placeholder|Message|Description))$/;

/** Files whose text is for developers, not users. */
const EXEMPT_FILES = [/[\\/]headless[\\/]utils[\\/]diagnostics\.ts$/, /[\\/]diagnostics[\\/]/];

/** Words: two letters in a row, in any script a default could be written in. */
const WORDY = /\p{L}{2,}/u;

function sources(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === "__tests__" || entry.name === "node_modules") continue;
      out.push(...sources(path));
    } else if (/\.tsx?$/.test(entry.name) && !/\.(test|stories)\.tsx?$/.test(entry.name)) {
      out.push(path);
    }
  }
  return out;
}

function nameOf(name: ts.PropertyName | ts.JsxAttributeName | ts.BindingName): string | undefined {
  if (ts.isIdentifier(name) || ts.isStringLiteral(name)) return name.text;
  if (ts.isJsxNamespacedName(name)) return `${name.namespace.text}:${name.name.text}`;
  return undefined;
}

/** The text of a literal that is only text: a string, or a template with nothing filled in. */
function literalText(node: ts.Node | undefined): string | undefined {
  if (node === undefined) return undefined;
  if (ts.isJsxExpression(node)) return literalText(node.expression);
  if (ts.isParenthesizedExpression(node)) return literalText(node.expression);
  if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) return node.text;
  if (ts.isTemplateExpression(node)) {
    const parts = [node.head.text, ...node.templateSpans.map((span) => span.literal.text)];
    const joined = parts.join(" ");
    return WORDY.test(joined) ? joined : undefined;
  }
  return undefined;
}

interface Finding {
  file: string;
  line: number;
  where: string;
  text: string;
}

function findHardCodedStrings(): Finding[] {
  const findings: Finding[] = [];
  for (const file of sources(src)) {
    if (EXEMPT_FILES.some((pattern) => pattern.test(file))) continue;
    const text = readFileSync(file, "utf8");
    const source = ts.createSourceFile(
      file,
      text,
      ts.ScriptTarget.Latest,
      true,
      file.endsWith(".tsx") ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
    );
    const report = (node: ts.Node, where: string, value: string) => {
      // An HTML entity (`&rsaquo;`) is a symbol, not a word.
      if (!WORDY.test(value.replace(/&#?\w+;/g, ""))) return;
      const { line } = source.getLineAndCharacterOfPosition(node.getStart(source));
      findings.push({
        file: relative(src, file).replace(/\\/g, "/"),
        line: line + 1,
        where,
        text: value.trim(),
      });
    };
    const visit = (node: ts.Node) => {
      if (ts.isJsxAttribute(node)) {
        const name = nameOf(node.name);
        const value = literalText(node.initializer);
        if (name !== undefined && LABEL_LIKE.test(name) && value !== undefined)
          report(node, name, value);
      } else if (ts.isPropertyAssignment(node)) {
        const name = nameOf(node.name);
        const value = literalText(node.initializer);
        if (name !== undefined && LABEL_LIKE.test(name) && value !== undefined)
          report(node, name, value);
      } else if (ts.isBindingElement(node) && node.initializer !== undefined) {
        const name = nameOf(node.propertyName ?? node.name);
        const value = literalText(node.initializer);
        if (name !== undefined && LABEL_LIKE.test(name) && value !== undefined)
          report(node, `${name} =`, value);
      } else if (ts.isJsxText(node)) {
        if (!node.containsOnlyTriviaWhiteSpaces) report(node, "text", node.text);
      }
      ts.forEachChild(node, visit);
    };
    visit(source);
  }
  return findings;
}

describe("React sources", () => {
  it("render no hard-coded user-visible text: it comes from the strings table", () => {
    const findings = findHardCodedStrings().map(
      (finding) => `${finding.file}:${finding.line}  ${finding.where}  ${finding.text}`,
    );
    expect(findings).toEqual([]);
  });
});
