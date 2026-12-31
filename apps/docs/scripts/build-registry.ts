import { createHash } from "node:crypto";
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  renameSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";
import { publicPackage, publicText } from "@weiui/core/distribution";
import { workflowCatalog } from "@weiui/core/registry/workflows";
import { Project, SyntaxKind } from "ts-morph";
import { type Node as BlueprintNode, blueprints } from "../../../packages/core/src/blueprint";
import { reactExport } from "../../../packages/mcp/src/component-export";
import { componentNames, IMPORT_SUBPATHS } from "../../../packages/mcp/src/component-facts";
import ui from "../../../packages/ui/package.json" with { type: "json" };
import { headingsWithLines } from "../src/lib/internal-links";
import { reactExample } from "./react-examples";
import type {
  RegistryComponentSchema,
  RegistryExampleSchema,
  RegistryIndex,
  RegistryPropSchema,
} from "./registry-schema";

/**
 * Build per-component JSON registry files + an index.
 *
 * Reads each component's source via `ts-morph` (for Props introspection) and
 * its docs page via regex (for examples + accessibility bullets), writes one
 * `<Name>.json` per component plus an `index.json` summary.
 */
export interface BuildRegistryOptions {
  /** Directory to emit registry files into. Created if missing. */
  outDir: string;
}

/** Package version label recorded in `index.json`. */
const REGISTRY_VERSION = ui.version;

/** Relative to process.cwd() (which is `apps/docs` at runtime). */
const REACT_COMPONENTS_DIR = join(
  process.cwd(),
  "..",
  "..",
  "packages",
  "react",
  "src",
  "components",
);
const DOCS_DIR = join(process.cwd(), "src", "app", "(en)", "docs");

/**
 * Component -> category bucket. Keeps registry consumers (CLI `list --category`,
 * MCP `list_components`, docs sidebar groupings) in sync.
 */
const CATEGORY_MAP: Record<string, string> = {
  // form
  Button: "form",
  ButtonGroup: "form",
  Checkbox: "form",
  Field: "form",
  Form: "form",
  SearchInput: "form",
  Input: "form",
  Label: "form",
  RadioGroup: "form",
  Select: "form",
  Switch: "form",
  Textarea: "form",
  ToggleGroup: "form",
  // overlay
  Dialog: "overlay",
  Drawer: "overlay",
  Menu: "overlay",
  Popover: "overlay",
  Toast: "overlay",
  Toaster: "overlay",
  Tooltip: "overlay",
  TooltipProvider: "overlay",
  CommandPalette: "overlay",
  // data
  DataTable: "data",
  TreeView: "data",
  Transfer: "data",
  Chart: "data",
  // navigation
  AppBar: "navigation",
  BottomNav: "navigation",
  Breadcrumb: "navigation",
  Link: "navigation",
  Pagination: "navigation",
  Sidebar: "navigation",
  SidebarSubMenu: "navigation",
  SpeedDial: "navigation",
  Stepper: "navigation",
  Tabs: "navigation",
  Timeline: "navigation",
  // feedback
  Alert: "feedback",
  EmptyState: "feedback",
  ProgressBar: "feedback",
  Skeleton: "feedback",
  Spinner: "feedback",
  // display
  Collapse: "display",
  Lyrics: "display",
  MediaBar: "display",
  PlayingMark: "display",
  Sparkline: "display",
  Accordion: "display",
  Avatar: "display",
  AvatarGroup: "display",
  Badge: "display",
  Card: "display",
  Chip: "display",
  IconTile: "display",
  Image: "display",
  List: "display",
  ListGroup: "display",
  ListItem: "display",
  Rating: "display",
  VirtualList: "display",
  FeedCard: "display",
  CommentThread: "display",
  HeroCard: "display",
  MediaViewer: "display",
  PagedText: "display",
  PosterCard: "display",
  ReaderProgress: "display",
  Shelf: "display",
  // layout
  AppShell: "layout",
  AppShellNotice: "layout",
  AspectRatio: "layout",
  Container: "layout",
  Divider: "layout",
  Grid: "layout",
  GridItem: "layout",
  ScrollArea: "layout",
  Spacer: "layout",
  Splitter: "layout",
  Stack: "layout",
  StackItem: "layout",
  // typography
  Code: "typography",
  Heading: "typography",
  Kbd: "typography",
  Prose: "typography",
  Text: "typography",
  // utility
  Portal: "utility",
  VisuallyHidden: "utility",
  // advanced-input
  AutoComplete: "advanced-input",
  Combobox: "advanced-input",
  ColorPicker: "advanced-input",
  FileUpload: "advanced-input",
  InputNumber: "advanced-input",
  InputOTP: "advanced-input",
  MultiSelect: "advanced-input",
  Slider: "advanced-input",
  // date
  Calendar: "date",
  DatePicker: "date",
  TimePicker: "date",
  // interactive (other)
  Editor: "interactive",
};

/**
 * Every component with a record, and its React folder: each component folder, and each component
 * Core's registry knows. A generated folder is named for its blueprint, the prefix the parts share,
 * which may not be the component's name (Stepper's is `Step`): a folder named for no component of
 * the registry whose `index.ts` exports one is that component's.
 */
function componentFolders(): Map<string, string> {
  const folders = existsSync(REACT_COMPONENTS_DIR)
    ? readdirSync(REACT_COMPONENTS_DIR).filter((name) =>
        statSync(join(REACT_COMPONENTS_DIR, name)).isDirectory(),
      )
    : [];
  const known = new Set(componentNames());
  const out = new Map<string, string>();
  for (const folder of folders) {
    const index = join(REACT_COMPONENTS_DIR, folder, "index.ts");
    const exported =
      known.has(folder) || !existsSync(index)
        ? []
        : [...readFileSync(index, "utf8").matchAll(/export\s*\{([^}]*)\}/g)].flatMap((match) =>
            (match[1] ?? "").split(",").map((item) => item.trim()),
          );
    const owner = exported.find((name) => known.has(name) && !folders.includes(name));
    out.set(owner ?? folder, folder);
  }
  for (const name of known) if (!out.has(name)) out.set(name, name);
  return new Map([...out].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)));
}

/** Strip `import("..../foo").Bar` noise from a ts-morph-rendered type string. */
function normalizeTypeText(type: string): string {
  return type
    .replace(/import\(["'][^"']+["']\)\./g, "")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^\|\s*/, "");
}

/** Pull the first one-line description from a JSDoc comment (no tags). */
function extractDescription(docText: string): string {
  // Strip the `/**` ... `*/` wrapping first so single-line JSDoc
  // (`/** hello */`) reduces to just "hello".
  let body = docText.trim();
  if (body.startsWith("/**")) body = body.slice(3);
  if (body.endsWith("*/")) body = body.slice(0, -2);
  // A standalone TSDoc remarks block is also readable API prose.
  const beforeTag = body.replace(/^\s*(?:\*\s*)?@remarks\s+/, "").split(/^\s*@/m)[0] ?? "";
  return beforeTag
    .split(/\r?\n/)
    .map((l) => l.replace(/^\s*\*\s?/, "").trim())
    .filter((l) => l.length > 0)
    .join(" ")
    .trim();
}

function extractDefaultTag(docText: string): string | undefined {
  const match = docText.match(/@default\s+([^\n*]+)/);
  if (!match) return undefined;
  const raw = match[1];
  if (!raw) return undefined;
  return (
    raw
      .replace(/^\s+|\s+$/g, "")
      .replace(/\*\/\s*$/, "")
      .trim() || undefined
  );
}

/**
 * Parse a component's `<Name>.tsx` via ts-morph. Returns empty array when the
 * file or the matching `<Name>Props` type is absent -- charts that share a file
 * (e.g. BarChart in Chart.tsx) fall into this branch.
 */
function extractProps(project: Project, tsxPath: string, typeName: string): RegistryPropSchema[] {
  if (!existsSync(tsxPath)) return [];
  const source = project.addSourceFileAtPath(tsxPath);
  const props: RegistryPropSchema[] = [];

  const iface = source.getInterface(typeName);
  if (iface) {
    for (const prop of iface.getProperties()) {
      const docs = prop.getJsDocs();
      const docText = docs.map((d) => d.getText()).join("\n");
      props.push({
        name: prop.getName(),
        type: normalizeTypeText(prop.getTypeNode()?.getText() ?? prop.getType().getText(prop)),
        default: extractDefaultTag(docText),
        required: !prop.hasQuestionToken(),
        description: extractDescription(docText),
      });
    }
    // `extends Omit<ComponentPropsWithoutRef<typeof Input>, "type">`: it takes Input's props too.
    for (const base of iface.getExtends()) {
      const text = base.getText();
      const from = /\btypeof (\w+)/.exec(text)?.[1];
      if (!from) continue;
      const taken = new Set([
        ...props.map((prop) => prop.name),
        ...[...text.matchAll(/"([^"]+)"/g)].map((match) => match[1]),
      ]);
      const path = join(REACT_COMPONENTS_DIR, from, `${from}.tsx`);
      props.push(
        ...extractProps(project, path, `${from}Props`).filter((prop) => !taken.has(prop.name)),
      );
    }
    return props;
  }

  // Fallback: `export type FooProps = Base & { ... }` -- read the intersected
  // literal members so `Button` (which uses a type alias) still surfaces props.
  const alias = source.getTypeAlias(typeName);
  if (alias) {
    const typeNode = alias.getTypeNode();
    if (typeNode?.isKind(SyntaxKind.IntersectionType)) {
      for (const member of typeNode.getTypeNodes()) {
        if (member.isKind(SyntaxKind.TypeLiteral)) {
          for (const prop of member.getMembers()) {
            if (!prop.isKind(SyntaxKind.PropertySignature)) continue;
            const docs = prop.getJsDocs();
            const docText = docs.map((d) => d.getText()).join("\n");
            props.push({
              name: prop.getName(),
              type: normalizeTypeText(prop.getTypeNode()?.getText() ?? ""),
              default: extractDefaultTag(docText),
              required: !prop.hasQuestionToken(),
              description: extractDescription(docText),
            });
          }
        }
      }
    } else if (typeNode?.isKind(SyntaxKind.TypeLiteral)) {
      for (const prop of typeNode.getMembers()) {
        if (!prop.isKind(SyntaxKind.PropertySignature)) continue;
        const docs = prop.getJsDocs();
        const docText = docs.map((d) => d.getText()).join("\n");
        props.push({
          name: prop.getName(),
          type: normalizeTypeText(prop.getTypeNode()?.getText() ?? ""),
          default: extractDefaultTag(docText),
          required: !prop.hasQuestionToken(),
          description: extractDescription(docText),
        });
      }
    }
  }

  return props;
}

/** PascalCase -> kebab-case (`DataTable` -> `data-table`). */
function toKebab(name: string): string {
  return name
    .replace(/([a-z0-9])([A-Z])/g, "$1-$2")
    .replace(/([A-Z])([A-Z][a-z])/g, "$1-$2")
    .toLowerCase();
}

function readFileIfExists(path: string): string | null {
  if (!existsSync(path)) return null;
  return readFileSync(path, "utf-8");
}

interface ComponentDoc {
  href: string;
  section: string;
}

/** Index each page once. As in site search, a Runtimes marker can name a section
 * whose heading is descriptive ("Charts", "StackItem props") or nested. */
function componentDocs() {
  const dir = join(DOCS_DIR, "components");
  const paths = existsSync(dir) ? readdirSync(dir).map((slug) => `components/${slug}`) : [];
  const pages = new Map<string, ComponentDoc>();
  const sections = new Map<string, ComponentDoc>();
  for (const path of [...paths, "ai-components"]) {
    const source = readFileIfExists(join(DOCS_DIR, path, "page.mdx"));
    if (!source) continue;
    const href = `/docs/${path}`;
    const lines = source.split(/\r?\n/);
    const headings = headingsWithLines(source).filter(({ level }) => level === 2 || level === 3);
    const grouped = headings.filter(({ level }) => level === 2).length > 1;
    if (path.startsWith("components/")) pages.set(path, { href, section: source });
    for (const [i, heading] of headings.entries()) {
      const { line, id, level } = heading;
      const intro = lines.slice(line + 1, headings[i + 1]?.line).join("\n");
      const marker = /^\s*<Runtimes name="(\w+)"/.exec(intro)?.[1];
      const name = marker ?? (level === 2 ? lines[line]?.slice(3).trim() : undefined);
      if (!name) continue;
      // Prefer the component's own grouped guide over a cross-reference (Toast in Overlays).
      if (sections.has(name) && !path.startsWith(`components/${toKebab(name)}-`)) continue;
      // Keep the introduction on dedicated pages. Form shares its page with Switch.
      if (!grouped && path === `components/${toKebab(name)}`) continue;
      const end = headings.slice(i + 1).find((next) => next.level <= level)?.line;
      sections.set(name, { href: `${href}#${id}`, section: lines.slice(line, end).join("\n") });
    }
  }
  return (name: string) =>
    sections.get(name) ??
    pages.get(`components/${toKebab(name)}`) ??
    pages.get(`components/${name.toLowerCase()}`);
}

/**
 * Extract fenced `tsx` code blocks that reference `<Name` or `Name(`.
 * Caps at 4 to keep payloads small. First match is labeled "Basic".
 */
function extractExamples(section: string, name: string, limit = 4): RegistryExampleSchema[] {
  const examples: RegistryExampleSchema[] = [];
  const fence = /```tsx\s*\n([\s\S]*?)```/g;
  const refTag = new RegExp(`<${name}[\\s/>]|${name}\\(`);
  let match: RegExpExecArray | null;
  // biome-ignore lint/suspicious/noAssignInExpressions: baseline 2026-12-16: was here before the linter; settle it when this code is next reworked
  while ((match = fence.exec(section)) !== null) {
    const code = match[1]?.trim() ?? "";
    if (!code) continue;
    if (!refTag.test(code)) continue;
    const label = examples.length === 0 ? "Basic" : `Variant ${examples.length + 1}`;
    examples.push({ label, code });
    if (examples.length >= limit) break;
  }
  return examples;
}

/**
 * Bullets from the sections about keyboard and accessibility: any `##`/`###` heading with
 * "accessibility", "a11y" or "keyboard" in it (`### Tabs keyboard + accessibility`).
 */
function extractAccessibility(section: string, limit = 10): string[] {
  const headingRe = /^(#{2,3})\s+(?=[^\n]*\b(?:accessibility|a11y|keyboard)\b)[^\n]*$/gim;
  const bullets: string[] = [];
  for (const match of section.matchAll(headingRe)) {
    const level = match[1]?.length ?? 2;
    const rest = section.slice((match.index ?? 0) + match[0].length);
    const stop = rest.search(new RegExp(`\\n#{2,${level}}\\s+`));
    const body = stop === -1 ? rest : rest.slice(0, stop);
    for (const line of body.split(/\r?\n/)) {
      const bullet = /^-\s+(.+)$/.exec(line.trim());
      const text = bullet?.[1]?.trim();
      if (text && !bullets.includes(text)) bullets.push(text);
    }
  }
  return bullets.slice(0, limit);
}

/**
 * First prose paragraph after a page title or a second- or third-level section heading:
 * the component's purpose. Empty when the page has none before its first code block.
 */
function extractDescriptionFromMdx(source: string): string {
  const withoutFrontmatter = source.replace(/^---[\s\S]*?---\n/, "");
  const lines = withoutFrontmatter.split(/\r?\n/);
  let sawHeading = false;
  const buffer: string[] = [];
  for (const line of lines) {
    if (!sawHeading) {
      if (/^#{1,3}\s+/.test(line)) sawHeading = true;
      continue;
    }
    const trimmed = line.trim();
    if (trimmed === "") {
      if (buffer.length > 0) break;
      continue;
    }
    if (trimmed.startsWith("#")) break;
    if (/^<\/?[A-Z]/.test(trimmed)) continue;
    if (/^```/.test(trimmed)) break;
    if (/^import\s/.test(trimmed)) continue;
    buffer.push(trimmed);
  }
  return buffer
    .join(" ")
    .replace(/\s+/g, " ")
    .replace(/`([^`]+)`/g, "$1")
    .trim();
}

/**
 * The parts each part renders around the consumer's content, outermost first, read off Core's
 * blueprints: the `use`s that enclose its default slot (SpeedDial renders its children inside
 * its own `SpeedDialMenu`). By part name; only the parts that render any.
 */
const childrenInParts: ReadonlyMap<string, readonly string[]> = (() => {
  const out = new Map<string, readonly string[]>();
  const find = (
    nodes: readonly BlueprintNode[],
    around: readonly string[],
  ): string[] | undefined => {
    for (const node of nodes) {
      if (typeof node === "string") continue;
      let found: string[] | undefined;
      if (node.$ === "slot")
        found = node.name === undefined || node.name === "default" ? [...around] : undefined;
      else if (node.$ === "use") found = find(node.children ?? [], [...around, node.part]);
      else if (node.$ === "el" || node.$ === "each") found = find(node.children ?? [], around);
      else if (node.$ === "when")
        found = find(node.show, around) ?? find(node.otherwise ?? [], around);
      if (found !== undefined) return found;
    }
    return undefined;
  };
  for (const blueprint of blueprints)
    for (const [name, part] of Object.entries(blueprint.parts)) {
      const around = find(part.render ?? part.children ?? [], []);
      if (around !== undefined && around.length > 0) out.set(name, around);
    }
  return out;
})();

/**
 * Find exported compound sub-components: named `<Prefix>Foo`, the prefix the folder is named for
 * (the component's name, or its blueprint's: Stepper's parts are `Step` and `StepSeparator`).
 */
function extractCompound(
  project: Project,
  tsxPath: string,
  prefix: string,
  name: string,
): string[] {
  if (!existsSync(tsxPath)) return [];
  const source = project.getSourceFile(tsxPath) ?? project.addSourceFileAtPath(tsxPath);
  const found = new Set<string>();
  for (const decl of source.getVariableDeclarations()) {
    const declName = decl.getName();
    if (declName.startsWith(prefix) && declName !== name && decl.isExported()) {
      found.add(declName);
    }
  }
  for (const fn of source.getFunctions()) {
    const fnName = fn.getName();
    if (fnName?.startsWith(prefix) && fnName !== name && fn.isExported()) {
      found.add(fnName);
    }
  }
  return Array.from(found).sort();
}

/** Every capitalised name the component's source file exports. */
function extractExports(project: Project, tsxPath: string): string[] {
  if (!existsSync(tsxPath)) return [];
  const source = project.getSourceFile(tsxPath) ?? project.addSourceFileAtPath(tsxPath);
  const names = [
    ...source.getVariableDeclarations().filter((decl) => decl.isExported()),
    ...source.getFunctions().filter((fn) => fn.isExported()),
  ].map((decl) => decl.getName() ?? "");
  return names.filter((name) => /^[A-Z]/.test(name)).sort();
}

/** For a component whose React source has no compound exports to read: the parts its examples import. */
function importedParts(examples: RegistryExampleSchema[], name: string): string[] {
  const found = new Set<string>();
  for (const example of examples)
    for (const match of example.code.matchAll(
      /import\s*\{([^}]*)\}\s*from\s*["']@weiui\/react["']/g,
    ))
      for (const item of (match[1] ?? "").split(",")) {
        const imported = item.trim().split(/\s+as\s+/)[0] ?? "";
        if (imported.startsWith(name) && imported !== name) found.add(imported);
      }
  return [...found].sort();
}

function buildComponent(
  project: Project,
  name: string,
  folder: string,
  published: ReadonlySet<string>,
  mdx: ComponentDoc | undefined,
): RegistryComponentSchema {
  const source =
    blueprints.find((b) => b.name === folder)?.entry === "ai"
      ? join(REACT_COMPONENTS_DIR, "..", "ai", "components")
      : REACT_COMPONENTS_DIR;
  const tsxPath = join(source, folder, `${folder}.tsx`);
  const description = mdx ? extractDescriptionFromMdx(mdx.section) : "";
  const examples = mdx ? extractExamples(mdx.section, name) : [];
  if (name === "Chart" && !examples.length) {
    examples.push({
      label: "Basic",
      code: 'import { BarChart } from "@weiui/react/chart";\n\n<BarChart title="Sales" data={[{ name: "May", sales: 12 }]} dataKeys={["sales"]} />',
    });
  }
  if (!examples.length)
    examples.push({ label: "Basic", code: reactExample(name, undefined).code.trim() });
  const accessibility = mdx ? extractAccessibility(mdx.section) : [];
  // Some previews show only markup. Supply the imports for the public JSX
  // elements it actually uses, without treating neighbouring components as parts.
  for (const example of examples) {
    if (/from\s*["']@weiui\/react/.test(example.code)) continue;
    const tags = new Set(
      [...example.code.matchAll(/<([A-Z]\w*)\b/g)]
        .map((match) => match[1])
        .filter((tag): tag is string => !!tag && published.has(tag)),
    );
    if (tags.size)
      example.code = `import { ${[...tags].join(", ")} } from "@weiui/react";\n\n${example.code}`;
  }
  const compound = extractCompound(project, tsxPath, folder, name).filter((part) =>
    published.has(part),
  );
  if (compound.length === 0)
    compound.push(...importedParts(examples, name).filter((part) => published.has(part)));

  const props = extractProps(project, tsxPath, `${name}Props`);

  const exports = [...new Set([...extractExports(project, tsxPath), ...compound])]
    .filter((part) => published.has(part))
    .sort();
  const childrenIn = Object.fromEntries(
    exports.flatMap((part) => {
      const around = childrenInParts.get(part);
      return around === undefined ? [] : [[part, [...around]]];
    }),
  );

  const subpath = IMPORT_SUBPATHS[reactExport(name)] ?? null;
  const importPath = subpath ?? "@weiui/react";

  return {
    name,
    category: CATEGORY_MAP[name] ?? (importPath.endsWith("/ai") ? "ai" : "interactive"),
    description,
    importPath,
    subpathImport: subpath,
    dependencies: ["@weiui/react", "@weiui/css", "@weiui/tokens"],
    props,
    compound,
    exports,
    ...(Object.keys(childrenIn).length > 0 ? { childrenIn } : {}),
    examples,
    accessibility,
    ...(mdx ? { docs: mdx.href } : {}),
  };
}

let recordCache: RegistryComponentSchema[] | undefined;

/** Every component's record, built once per process. */
export function buildRegistryRecords(): RegistryComponentSchema[] {
  if (recordCache) return recordCache;
  // Shared ts-morph Project -- cheaper than spinning one per component.
  const project = new Project({
    useInMemoryFileSystem: false,
    skipAddingFilesFromTsConfig: true,
    compilerOptions: { allowJs: false, jsx: 4 /* ReactJSX */ },
  });
  // A source module may also export internal contexts and helpers. Only the
  // corresponding public entry can tell a consumer which parts they may import.
  const entries = new Map<string, Set<string>>();
  const docFor = componentDocs();
  recordCache = [...componentFolders()].map(([name, folder]) => {
    const path = IMPORT_SUBPATHS[reactExport(name)];
    const file = path ? `${path.split("/").at(-1)}-entry.ts` : "index.ts";
    let published = entries.get(file);
    if (!published) {
      const entry = project.addSourceFileAtPath(join(REACT_COMPONENTS_DIR, "..", file));
      published = new Set(entry.getExportedDeclarations().keys());
      entries.set(file, published);
    }
    return buildComponent(project, name, folder, published, docFor(name));
  });
  return recordCache;
}

export function buildRegistry(opts: BuildRegistryOptions): RegistryIndex {
  const { outDir } = opts;
  mkdirSync(outDir, { recursive: true });

  const indexEntries: RegistryIndex["components"] = [];
  // `generatedAt` identifies the content, not the moment: a hash of every published file. The
  // same inputs write the same bytes, so a rebuild changes nothing that reads the registry (the
  // MCP companion tarball and the checks cached on it). No reader uses the value as a date.
  const content = createHash("sha256");
  for (const component of buildRegistryRecords()) {
    // The records name the internal units; the published files name what a reader installs and
    // imports (`@weiui/react` → the public subpath, dependencies → the public package).
    const published = {
      ...component,
      // Convert real lines before JSON escaping: an installation hint inside a
      // snippet must not strip the module subpath from its import on another line.
      examples: component.examples.map((example) => ({
        ...example,
        code: publicText(example.code),
      })),
      dependencies: [...new Set(component.dependencies.map((name) => publicPackage(name) ?? name))],
    };
    // Compact the records shared by the site and MCP tarball. Convert each
    // string separately so a command cannot change a neighbouring import.
    const text = `${JSON.stringify(published, (_, value) =>
      typeof value === "string" ? publicText(value) : value,
    )}\n`;
    content.update(`${component.name}.json\0${text}\0`);
    writeIfChanged(join(outDir, `${component.name}.json`), text);
    indexEntries.push({
      name: component.name,
      category: component.category,
      description: publicText(component.description),
      docs: component.docs,
      url: `https://ui.wei-dev.com/registry/${component.name}.json`,
      exports: [
        ...new Set([
          reactExport(component.name),
          ...component.compound,
          ...(component.exports ?? []),
        ]),
      ],
    });
  }

  content.update(`index.json\0${JSON.stringify(indexEntries)}\0${REGISTRY_VERSION}`);
  const workflows = workflowCatalog(REGISTRY_VERSION);
  content.update(JSON.stringify(workflows));
  const index: RegistryIndex = {
    workflows,
    components: indexEntries,
    generatedAt: `sha256-${content.digest("hex").slice(0, 16)}`,
    version: REGISTRY_VERSION,
  };
  writeIfChanged(join(outDir, "index.json"), `${JSON.stringify(index)}\n`);

  return index;
}

/**
 * Writes `text` only when the file does not already hold it, and then through a temporary file
 * renamed into place: the docs build reruns this script after the `build:registry` task, and a
 * reader running beside it (MCP's tests) must never meet a half-written file.
 */
function writeIfChanged(path: string, text: string): void {
  if (existsSync(path) && readFileSync(path, "utf-8") === text) return;
  const temporary = `${path}.${process.pid}.tmp`;
  writeFileSync(temporary, text, "utf-8");
  renameSync(temporary, path);
}

// CLI entry -- invoked by the docs build pipeline.
const isMain =
  typeof process !== "undefined" &&
  process.argv[1] &&
  process.argv[1].replace(/\\/g, "/").endsWith("scripts/build-registry.ts");

if (isMain) {
  const outDir = join(process.cwd(), "public", "registry");
  const index = buildRegistry({ outDir });
  console.log(`Wrote ${index.components.length} component registry files to ${outDir}`);
}
