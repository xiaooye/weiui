/**
 * Every ```tsx example the docs show must work: it type-checks against the real `@weiui/react`
 * types and renders once in jsdom without throwing or logging a React warning.
 *
 * The same blocks feed the pages, `llms-full.txt` (inlined MDX) and the registry JSON that the
 * MCP server's `get_example` serves (`extractExamples` in scripts/build-registry.ts takes the
 * first four ```tsx blocks that mention the component) - so one check covers all four.
 *
 * How a block becomes a module (rules, in order):
 *  1. Only ```tsx fences and `<Preview code={`...`}>` strings (the Code tab of a demo) are examples. css / html / bash / ts / json / bare fences are skipped
 *     ("not-tsx"), counted below, not parsed.
 *  2. A block is split into top-level chunks (a chunk starts on a column-0 line while no bracket or
 *     template literal is open). `import` lines are kept; `//` comment chunks are dropped; a chunk
 *     starting with `<` is JSX; anything else is a declaration.
 *  3. Names that are @weiui/react exports and are neither imported nor declared in the block are
 *     imported implicitly - the registry's get_example examples are bare `<Button ... />` lines
 *     without an import. Nothing else is implicit: hooks, helpers and state must be in the block.
 *     A block with its own `export default` is type-checked and loaded as written, not mounted.
 *  4. With JSX chunks: declarations and JSX go into one component, JSX in a fragment; `export`ed
 *     declarations stay at module level. Without JSX: the block runs as a module (render nothing).
 *
 * Skips (each has an explicit, testable predicate in `skipReason`; there is no catch-all):
 *  - "anti-pattern": the block shows wrong code on purpose (a `// Bad`-style marker comment).
 *  - "placeholder": the block contains a `...` / `…` elision line, so it is a shape, not code.
 *  - "external-import": the block imports a package the docs app does not install (shadcn `@/`
 *    aliases, MUI, Radix, tiptap, recharts, ...): foreign or optional-peer code that cannot be
 *    resolved here. The @weiui parts of such blocks are not checked.
 *  - "not-tsx": see 1.
 *
 * KNOWN_FAILURES lists examples that fail because the library looks wrong, not the example.
 */
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { act, render } from "@testing-library/react";
import { createElement } from "react";
import ts from "typescript";
import { afterAll, describe, expect, it, vi } from "vitest";

const DOCS_ROOT = join(process.cwd(), "src", "app", "docs");
const APP_ROOT = process.cwd();

/** Known failures: `"<page>#<n>"` (n = index among that page's blocks, any language) -> reason. */
const ASCHILD =
  "DialogTrigger/DialogClose/MenuTrigger have no `asChild` (Button and SidebarItem do); the migration page promises Radix-style asChild";
const KNOWN_FAILURES: Record<string, string> = {
  "components/data#0":
    "DataTableProps.columns is ColumnDef<TData, unknown>[] so the library's own createColumnHelper columns (AccessorKeyColumnDef<User, string>) do not type-check; should be ColumnDef<TData, any>[]",
  "components/toast-chip-progress#5":
    'Chip has no color="warning" (no type, no .wui-chip--warning) while Badge/ProgressBar/Checkbox do',
  "migration#1": ASCHILD,
  "migration#5": ASCHILD,
  "migration#9": ASCHILD,
  "migration#20": ASCHILD,
  "migration#22": ASCHILD,
  "migration#29": ASCHILD,
  "migration#33": ASCHILD,
  "patterns/form-decisions#3":
    "Select has no `name` prop, so its value cannot take part in native form submission as the page says",
};

interface Block {
  id: string;
  page: string;
  lang: string;
  code: string;
}

function walk(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) out.push(...walk(full));
    else if (entry === "page.mdx") out.push(full);
  }
  return out.sort();
}

function readBlocks(): Block[] {
  const blocks: Block[] = [];
  for (const file of walk(DOCS_ROOT)) {
    const page =
      relative(DOCS_ROOT, file)
        .replace(/\\/g, "/")
        .replace(/\/?page\.mdx$/, "") || "/";
    const text = readFileSync(file, "utf-8").replace(/\r\n/g, "\n");
    let n = 0;
    for (const m of text.matchAll(/^```([a-zA-Z]*)[^\n]*\n([\s\S]*?)^```/gm)) {
      blocks.push({ id: `${page}#${n++}`, page, lang: m[1] || "text", code: m[2] ?? "" });
    }
    // `<Preview code={`...`}>`: the source shown in a demo's Code tab (a template literal).
    let p = 0;
    for (const m of text.matchAll(/\bcode=\{`((?:[^`\\]|\\.)*)`\}/g)) {
      const code = (m[1] ?? "").replace(/\\([`$\\])/g, "$1");
      blocks.push({ id: `${page}#preview-${p++}`, page, lang: "tsx", code });
    }
  }
  return blocks;
}

function importsMissingPackage(code: string): boolean {
  for (const m of code.matchAll(/^\s*import\b[^"']*?["']([^"']+)["']/gm)) {
    const spec = m[1] as string;
    if (spec.startsWith(".")) continue;
    if (spec.startsWith("@/")) return true;
    const pkg = spec
      .split("/")
      .slice(0, spec.startsWith("@") ? 2 : 1)
      .join("/");
    if (!existsSync(join(APP_ROOT, "node_modules", pkg))) return true;
  }
  return false;
}

function skipReason(
  block: Block,
): "not-tsx" | "anti-pattern" | "placeholder" | "external-import" | null {
  if (block.lang !== "tsx") return "not-tsx";
  if (importsMissingPackage(block.code)) return "external-import";
  if (/^\s*\/\/\s*(bad|wrong|don'?t|avoid|incorrect)\b/im.test(block.code)) return "anti-pattern";
  if (/^\s*(\.\.\.|…)\s*$/m.test(block.code)) return "placeholder";
  return null;
}

/** Split into top-level chunks; a chunk starts on a column-0 line when nothing is open. */
function chunkify(code: string): string[] {
  const chunks: string[] = [];
  let depth = 0;
  let inTemplate = false;
  for (const line of code.split("\n")) {
    const startsChunk =
      depth === 0 &&
      !inTemplate &&
      /^[^\s})\]>]/.test(line) &&
      !line.startsWith("</") &&
      !line.startsWith("/>");
    if (startsChunk || chunks.length === 0) chunks.push(line);
    else chunks[chunks.length - 1] += `\n${line}`;
    for (const ch of line.replace(/\/\/.*$/, "")) {
      if (ch === "`") inTemplate = !inTemplate;
      else if (!inTemplate) {
        if ("({[".includes(ch)) depth++;
        else if (")}]".includes(ch)) depth--;
      }
    }
  }
  return chunks.filter((c) => c.trim() !== "");
}

function declaredNames(code: string): Set<string> {
  const names = new Set<string>();
  for (const m of code.matchAll(
    /\b(?:const|let|var|function|class|type|interface)\s+([A-Za-z_$][\w$]*)/g,
  ))
    names.add(m[1] as string);
  for (const m of code.matchAll(/\b(?:const|let|var)\s*[[{]([^\]}=]*)[\]}]/g))
    for (const n of (m[1] as string).split(",")) names.add(n.replace(/.*:/, "").trim());
  for (const m of code.matchAll(/^import\s+([\s\S]*?)\s+from\s+["'][^"']+["'];?/gm))
    for (const n of (m[1] as string).replace(/[{}*]/g, " ").split(/[\s,]+/)) names.add(n);
  return names;
}

function toModule(block: Block, weiuiReactExports: ReadonlySet<string>): string {
  if (/^export default\b/m.test(block.code)) {
    // The block brings its own default export (a Next layout/page needing `<html>`): type-check and
    // load it as written, but do not mount it inside a <div>.
    return `${block.code}\nexport const __moduleOnly = true;\n`;
  }
  const chunks = chunkify(block.code);
  const imports: string[] = [];
  const moduleLevel: string[] = [];
  const decls: string[] = [];
  const jsx: string[] = [];
  for (const chunk of chunks) {
    const head = chunk.trimStart();
    if (/^import\b/.test(head)) imports.push(chunk);
    else if (head.startsWith("//")) continue;
    else if (head.startsWith("<")) jsx.push(chunk);
    else if (/^export\b/.test(head)) moduleLevel.push(chunk);
    else decls.push(chunk);
  }
  const declared = declaredNames(block.code);
  const used = new Set(block.code.replace(/\/\/.*$/gm, "").match(/\b[A-Za-z_$][\w$]*\b/g) ?? []);
  const implicit = [...used].filter((n) => weiuiReactExports.has(n) && !declared.has(n));
  const header = [...imports];
  if (implicit.length > 0) header.push(`import { ${implicit.join(", ")} } from "@weiui/react";`);
  if (jsx.length === 0) {
    return `${header.join("\n")}\n${moduleLevel.join("\n")}\n${decls.join("\n")}\nexport {};\n`;
  }
  return `${header.join("\n")}
${moduleLevel.join("\n")}
export default function Example() {
${decls.join("\n")}
return (<>
${jsx.join("\n")}
</>);
}
`;
}

function loadCompilerOptions(): ts.CompilerOptions {
  const read = ts.readConfigFile(join(APP_ROOT, "tsconfig.json"), ts.sys.readFile);
  const parsed = ts.parseJsonConfigFileContent(read.config, ts.sys, APP_ROOT);
  return {
    ...parsed.options,
    jsx: ts.JsxEmit.ReactJSX,
    noEmit: true,
    incremental: false,
    composite: false,
    tsBuildInfoFile: undefined,
    noUnusedLocals: false,
    noUnusedParameters: false,
    plugins: undefined,
    types: ["react", "react-dom"],
  };
}

function typeCheck(files: Map<string, string>): Map<string, string[]> {
  const options = loadCompilerOptions();
  const host = ts.createCompilerHost(options);
  const { fileExists, readFile, getSourceFile } = host;
  host.fileExists = (f) => files.has(f) || fileExists.call(host, f);
  host.readFile = (f) => files.get(f) ?? readFile.call(host, f);
  host.getSourceFile = (f, lang, onError, shouldCreate) => {
    const text = files.get(f);
    return text === undefined
      ? getSourceFile.call(host, f, lang, onError, shouldCreate)
      : ts.createSourceFile(f, text, lang, true, ts.ScriptKind.TSX);
  };
  const program = ts.createProgram([...files.keys()], options, host);
  const result = new Map<string, string[]>();
  for (const file of files.keys()) {
    const sf = program.getSourceFile(file);
    if (!sf) continue;
    const diags = [...program.getSyntacticDiagnostics(sf), ...program.getSemanticDiagnostics(sf)];
    result.set(
      file,
      diags.map((d) => {
        const { line } = sf.getLineAndCharacterOfPosition(d.start ?? 0);
        return `L${line + 1} TS${d.code}: ${ts.flattenDiagnosticMessageText(d.messageText, " ")}`;
      }),
    );
  }
  return result;
}

const virtualPath = (id: string) =>
  join(APP_ROOT, ".doc-examples", `${id.replace(/[^\w]+/g, "_")}.tsx`).replace(/\\/g, "/");

const blocks = readBlocks();
const skipped = new Map<string, Block[]>();
const candidates: Block[] = [];
for (const b of blocks) {
  const reason = skipReason(b);
  if (reason) skipped.set(reason, [...(skipped.get(reason) ?? []), b]);
  else candidates.push(b);
}

describe("docs examples", () => {
  const failures: string[] = [];
  const unexpectedPasses: string[] = [];
  let checked = 0;

  afterAll(() => {
    const skips = [...skipped].map(([r, l]) => `${r}: ${l.length}`).join(", ");
    console.info(
      `[doc-examples] blocks ${blocks.length}; checked ${checked}; skipped ${skips}; known failures ${Object.keys(KNOWN_FAILURES).length}`,
    );
  });

  it("type-checks and renders every complete example", async () => {
    const reactExports = new Set(Object.keys(await import("@weiui/react")));
    const files = new Map<string, string>();
    const modules = new Map<string, string>();
    for (const b of candidates) {
      const source = toModule(b, reactExports);
      modules.set(b.id, source);
      files.set(virtualPath(b.id), source);
    }
    const diagnostics = typeCheck(files);

    for (const b of candidates) {
      const problems = [...(diagnostics.get(virtualPath(b.id)) ?? [])];
      const source = modules.get(b.id) as string;
      if (problems.length === 0) problems.push(...(await renderOnce(source)));
      const known = b.id in KNOWN_FAILURES;
      if (problems.length === 0) {
        checked++;
        if (known) unexpectedPasses.push(b.id);
      } else if (!known) {
        failures.push(`${b.id}\n    ${problems.join("\n    ")}`);
      }
    }
    expect(failures.join("\n"), "failing examples").toBe("");
    expect(unexpectedPasses, "remove these from KNOWN_FAILURES").toEqual([]);
  }, 55_000);

  it("keeps the skip rules and the known set honest", () => {
    expect(existsSync(DOCS_ROOT)).toBe(true);
    for (const id of Object.keys(KNOWN_FAILURES)) {
      expect(
        candidates.some((b) => b.id === id),
        `${id} is in KNOWN_FAILURES but is not a checked example`,
      ).toBe(true);
    }
    expect(candidates.length).toBeGreaterThan(100);
  });
});

async function renderOnce(source: string): Promise<string[]> {
  const js = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      jsx: ts.JsxEmit.ReactJSX,
      esModuleInterop: true,
    },
  }).outputText;
  const loaded = new Map<string, unknown>();
  const specs = new Set([
    "react/jsx-runtime",
    ...[...js.matchAll(/require\("([^"]+)"\)/g)].map((m) => m[1] as string),
  ]);
  for (const spec of specs) loaded.set(spec, await import(/* @vite-ignore */ spec));
  if (!window.matchMedia) {
    // jsdom has no matchMedia; the theme examples read it.
    window.matchMedia = ((query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => false,
    })) as typeof window.matchMedia;
  }
  const logged: string[] = [];
  const spies = (["error", "warn"] as const).map((level) =>
    vi.spyOn(console, level).mockImplementation((...args: unknown[]) => {
      logged.push(`console.${level}: ${args.map(String).join(" ").split("\n")[0]}`);
    }),
  );
  try {
    const mod: { exports: { default?: () => unknown; __moduleOnly?: boolean } } = { exports: {} };
    new Function("require", "exports", "module", js)(
      (spec: string) => {
        const m = loaded.get(spec) as { default?: unknown } | undefined;
        if (!m) throw new Error(`unloaded import ${spec}`);
        return m;
      },
      mod.exports,
      mod,
    );
    if (!mod.exports.__moduleOnly && typeof mod.exports.default === "function") {
      const { unmount } = render(createElement(mod.exports.default as () => never));
      await act(async () => {});
      unmount();
    }
  } catch (error) {
    logged.push(`threw: ${error instanceof Error ? error.message.split("\n")[0] : String(error)}`);
  } finally {
    for (const spy of spies) spy.mockRestore();
  }
  return logged;
}
