import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { getComponentMetadata } from "@weiui/core/registry";
import { specsOfComponent } from "@weiui/core/spec";
import ts from "typescript";

/**
 * The tools the props checks stand on. `ReactProps` asks the TypeScript compiler what props a React
 * export takes and declares itself (with their JSDoc), independently of the build script that
 * writes the API reference; `readDocumentedProps` finds a props table written by hand in a page
 * (there should be none: `<ApiReference>` renders them); `specNames` reads the specification's options.
 */

const DOCS_COMPONENTS = join(process.cwd(), "src", "app", "(en)", "docs", "components");
const APP_ROOT = process.cwd();

/** The entry points of the React runtime; a documented component is exported from one of them. */
const REACT_ENTRIES = [
  "@weiui/react",
  "@weiui/react/ai",
  "@weiui/react/editor",
  "@weiui/react/chart",
  "@weiui/react/data-table",
];

/**
 * Headings that name a group of exports, or a function's options: what the heading stands for.
 * Everything else is read as the names in the heading itself.
 */
const HEADING_ALIASES: Readonly<Record<string, readonly string[]>> = {
  Chart: ["BarChart", "LineChart", "AreaChart", "PieChart", "DonutChart", "RadarChart"],
  Charts: ["BarChart", "LineChart", "AreaChart", "PieChart", "DonutChart", "RadarChart"],
};

export interface DocumentedProp {
  /** `components/form`. */
  page: string;
  /** The heading the table sits under, for the failure message. */
  where: string;
  /** The exports the table is about. */
  targets: string[];
  name: string;
}

function walkPages(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) out.push(...walkPages(full));
    else if (entry === "page.mdx") out.push(full);
  }
  return out.sort();
}

/** Capitalised identifiers in a heading: `Step / StepSeparator props` gives Step, StepSeparator. */
function headingNames(heading: string): string[] {
  return [
    ...heading.replace(/`/g, "").matchAll(/\b[A-Z][A-Za-z0-9]*\b|\b[a-z][A-Za-z0-9]*(?=\(\))/g),
  ]
    .map((match) => match[0])
    .filter((word) => word !== "Props" && word !== "CSS" && word !== "Classes");
}

const cell = (text: string) => text.trim().replace(/^`|`$/g, "");

/** Every documented prop of every component page: the `Prop`, `Option`, `Field` and `Component | Prop` tables. */
export function readDocumentedProps(
  exportsOf: (name: string) => boolean,
  root = DOCS_COMPONENTS,
): DocumentedProp[] {
  const found: DocumentedProp[] = [];
  for (const file of walkPages(root)) {
    const page = `components/${relative(root, file)
      .replace(/\\/g, "/")
      .replace(/\/?page\.mdx$/, "")}`;
    const lines = readFileSync(file, "utf8").replace(/\r\n/g, "\n").split("\n");
    let h1 = "";
    let h2 = "";
    let h3 = "";
    let fence = false;
    let kind: "prop" | "component-prop" | null = null;
    for (const line of lines) {
      if (/^```/.test(line)) {
        fence = !fence;
        continue;
      }
      if (fence) continue;
      const heading = /^(#{1,3}) (.*)/.exec(line);
      if (heading?.[1] === "#") h1 = heading[2] ?? "";
      else if (heading?.[1] === "##") {
        h2 = heading[2] ?? "";
        h3 = "";
      } else if (heading?.[1] === "###") h3 = heading[2] ?? "";
      if (!line.startsWith("|")) {
        kind = null;
        continue;
      }
      const cells = line
        .split(/(?<!\\)\|/)
        .slice(1, -1)
        .map(cell);
      if (cells.every((c) => /^[-: ]*$/.test(c))) continue;
      if (kind === null) {
        if (["Prop", "Option", "Field"].includes(cells[0] ?? "")) kind = "prop";
        else if (cells[0] === "Component" && cells[1] === "Prop") kind = "component-prop";
        continue;
      }
      const resolve = (heading: string) =>
        headingNames(heading).flatMap((word) => HEADING_ALIASES[word] ?? [word]);
      // The page's own folder names its component when no heading does: `color-picker` is ColorPicker.
      const slug = (page.split("/")[1] ?? "")
        .split("-")
        .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
        .join("");
      const inHeading =
        [h3, h2, h1].map(resolve).find((names) => names.some(exportsOf)) ??
        (exportsOf(slug) ? [slug] : []);
      const where = [h2, h3].filter(Boolean).join(" > ") || h1;
      if (kind === "prop") found.push({ page, where, targets: inHeading, name: cells[0] ?? "" });
      else
        found.push({
          page,
          where,
          targets: resolve(cells[0] ?? "").length > 0 ? resolve(cells[0] ?? "") : inHeading,
          name: cells[1] ?? "",
        });
    }
  }
  return found;
}

/** The names of the props each exported component declares, read from the React types. */
export class ReactProps {
  private readonly checker: ts.TypeChecker;
  private readonly modules: ts.Symbol[];
  private readonly cache = new Map<string, Set<string> | null>();
  private entryFile!: ts.SourceFile;

  constructor() {
    const read = ts.readConfigFile(join(APP_ROOT, "tsconfig.json"), ts.sys.readFile);
    const parsed = ts.parseJsonConfigFileContent(read.config, ts.sys, APP_ROOT);
    const options: ts.CompilerOptions = {
      ...parsed.options,
      noEmit: true,
      incremental: false,
      composite: false,
      tsBuildInfoFile: undefined,
      plugins: undefined,
      types: ["react", "react-dom"],
    };
    const entry = join(APP_ROOT, ".docs-props-entry.ts").replace(/\\/g, "/");
    const source = REACT_ENTRIES.map(
      (spec, i) => `import * as m${i} from "${spec}";\nexport { m${i} };`,
    ).join("\n");
    const host = ts.createCompilerHost(options);
    const { fileExists, readFile, getSourceFile } = host;
    host.fileExists = (f) => f === entry || fileExists.call(host, f);
    host.readFile = (f) => (f === entry ? source : readFile.call(host, f));
    host.getSourceFile = (f, lang, onError, shouldCreate) =>
      f === entry
        ? ts.createSourceFile(f, source, lang, true)
        : getSourceFile.call(host, f, lang, onError, shouldCreate);
    const program = ts.createProgram([entry], options, host);
    this.checker = program.getTypeChecker();
    const sf = program.getSourceFile(entry);
    if (sf) this.entryFile = sf;
    const moduleSymbol = sf ? this.checker.getSymbolAtLocation(sf) : undefined;
    this.modules = moduleSymbol
      ? this.checker
          .getExportsOfModule(moduleSymbol)
          .map((symbol) => this.checker.getAliasedSymbol(symbol))
      : [];
  }

  /** Whether `name` is exported from a React entry point. */
  has(name: string): boolean {
    return this.exportOf(name) !== undefined;
  }

  private exportOf(name: string): ts.Symbol | undefined {
    for (const module of this.modules) {
      const symbol = this.checker.getExportsOfModule(module).find((s) => s.getName() === name);
      if (symbol)
        return symbol.flags & ts.SymbolFlags.Alias ? this.checker.getAliasedSymbol(symbol) : symbol;
    }
    return undefined;
  }

  /** The types whose members are the props of export `name` (see `of`). */
  private propTypes(name: string): ts.Type[] {
    const symbol = this.exportOf(name);
    const types: ts.Type[] = [];
    if (!symbol) return types;
    const declaration = symbol.valueDeclaration ?? symbol.declarations?.[0];
    if (symbol.flags & ts.SymbolFlags.Value && declaration) {
      const type = this.checker.getTypeOfSymbol(symbol);
      const isComponent = /^[A-Z]/.test(name);
      for (const signature of this.checker.getSignaturesOfType(type, ts.SignatureKind.Call)) {
        const parameters = isComponent ? signature.parameters.slice(0, 1) : signature.parameters;
        for (const parameter of parameters) {
          const parameterType = this.checker.getTypeOfSymbolAtLocation(parameter, declaration);
          if (
            !isComponent &&
            /ReactNode|^string|^number|^boolean/.test(this.checker.typeToString(parameterType))
          )
            continue;
          types.push(parameterType);
        }
      }
    } else if (symbol.flags & ts.SymbolFlags.Type) {
      types.push(this.checker.getDeclaredTypeOfSymbol(symbol));
    }
    return types;
  }

  /** The props `name` declares in this repository's own types, with their JSDoc (see `declaredProps`). */
  declared(name: string): DeclaredProp[] {
    const out = new Map<string, DeclaredProp>();
    for (const type of this.propTypes(name))
      for (const part of type.isUnion() ? type.types : [type])
        for (const property of this.checker.getPropertiesOfType(part)) {
          const declarations = property.declarations ?? [];
          // Own: declared in this repository, or made by a styling helper's type (no source
          // declaration of its own, as the variants of a button); not one of the DOM's attributes.
          const foreignDeclaration = declarations.find((d) =>
            isForeignDeclaration(d.getSourceFile().fileName),
          );
          if (HELPER_PROPS.has(property.getName()) || out.has(property.getName())) continue;
          const own = declarations[0] ?? this.entryFile;
          const propType = this.checker.getTypeOfSymbolAtLocation(property, own);
          // A DOM attribute is not the component's own, unless the component narrows it (a
          // button's `color` is a palette of words, the DOM's is any string).
          if (foreignDeclaration) {
            const full = ts.TypeFormatFlags.NoTruncation;
            const ours = this.checker.typeToString(propType, undefined, full);
            const dom = this.checker.typeToString(
              this.checker.getTypeAtLocation(foreignDeclaration),
              undefined,
              full,
            );
            if (!/^"/.test(ours) || ours === dom) continue;
          }
          const tag = property.getJsDocTags(this.checker).find((t) => t.name === "default");
          const defaultText = tag ? ts.displayPartsToString(tag.text).trim() : "";
          out.set(property.getName(), {
            name: property.getName(),
            type: this.checker
              .typeToString(propType, undefined, ts.TypeFormatFlags.NoTruncation)
              .replace(/import\(["'][^"']+["']\)\./g, "")
              .replace(/\s+/g, " ")
              .replace(/ \| undefined$/, ""),
            optional: (property.flags & ts.SymbolFlags.Optional) !== 0,
            ...(defaultText ? { default: defaultText } : {}),
            description: [
              ts.displayPartsToString(property.getDocumentationComment(this.checker)),
              ...property
                .getJsDocTags(this.checker)
                .filter((t) => t.name === "remarks")
                .map((t) => ts.displayPartsToString(t.text)),
            ]
              .filter(Boolean)
              .join(" ")
              .replace(/\s+/g, " ")
              .trim(),
          });
        }
    return [...out.values()];
  }

  /**
   * The props `name` takes, including those it inherits: a component's first parameter, a
   * function's object-typed parameters (`toast(title, options)`), a type's members.
   */
  of(name: string): Set<string> | null {
    const cached = this.cache.get(name);
    if (cached !== undefined) return cached;
    const symbol = this.exportOf(name);
    let result: Set<string> | null = null;
    if (symbol) {
      const names = new Set<string>();
      const add = (t: ts.Type) => {
        for (const part of t.isUnion() ? t.types : [t])
          for (const property of this.checker.getPropertiesOfType(part))
            names.add(property.getName());
      };
      const declaration = symbol.valueDeclaration ?? symbol.declarations?.[0];
      if (symbol.flags & ts.SymbolFlags.Value && declaration) {
        const type = this.checker.getTypeOfSymbol(symbol);
        const isComponent = /^[A-Z]/.test(name);
        for (const signature of this.checker.getSignaturesOfType(type, ts.SignatureKind.Call)) {
          const parameters = isComponent ? signature.parameters.slice(0, 1) : signature.parameters;
          for (const parameter of parameters) {
            const parameterType = this.checker.getTypeOfSymbolAtLocation(parameter, declaration);
            if (
              !isComponent &&
              /ReactNode|^string|^number|^boolean/.test(this.checker.typeToString(parameterType))
            )
              continue;
            add(parameterType);
          }
        }
      } else if (symbol.flags & ts.SymbolFlags.Type) {
        add(this.checker.getDeclaredTypeOfSymbol(symbol));
      }
      result = names.size > 0 ? names : null;
    }
    this.cache.set(name, result);
    return result;
  }
}

/** The option names of every Core controller behind a registry component (the specification's, plumbing included). */
export function specNames(name: string): Set<string> {
  const entry = getComponentMetadata(name);
  const names = new Set<string>();
  if (entry?.component === undefined) return names;
  for (const spec of specsOfComponent(entry.component))
    for (const option of spec.options) names.add(option.name);
  return names;
}

/** One prop a React component declares itself (not one it inherits from the DOM's attributes). */
export interface DeclaredProp {
  name: string;
  type: string;
  optional: boolean;
  default?: string;
  /** The JSDoc summary, empty when there is none. */
  description: string;
}

/** A declaration of the DOM's attributes: React's types and the compiler's libraries. */
const isForeignDeclaration = (file: string) =>
  /[\\/]@types[\\/]react/.test(file) || /[\\/]typescript[\\/]lib[\\/]/.test(file);

/** Variant props that a styling helper adds to every component's type, which no one sets. */
const HELPER_PROPS = new Set(["class", "className", "style"]);
