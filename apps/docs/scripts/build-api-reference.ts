import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { pathToFileURL } from "node:url";
import { publicText } from "@weiui/core/distribution";
import { componentRegistry } from "@weiui/core/registry";
import { type ComponentSpec, specsOfComponent } from "@weiui/core/spec";
import ts from "typescript";
import { reactExport } from "../../../packages/mcp/src/component-export";
import {
  componentFacts,
  IMPORT_SUBPATHS,
  partTag,
  plainType,
} from "../../../packages/mcp/src/component-facts";
import { behaviorScenarios } from "../../../packages/scenarios/src/index";
import { controllerDeclarations } from "../../../scripts/lib/controller-declarations";
import type {
  ApiComponent,
  ApiExample,
  ApiMember,
  ApiPart,
  ApiProp,
  ApiReferenceData,
  ApiRuntime,
  ApiScenario,
} from "../src/lib/api-reference-types";
import { buildRegistryRecords } from "./build-registry";
import { type DeclaredProp, ReactProps } from "./docs-props";
import { reactExample } from "./react-examples";
import { runtimeBindings } from "./runtime-bindings";
import { runtimes as RUNTIMES, runtimeMatrix } from "./runtime-matrix";
import { elementExamples, styles, templateExample } from "./template-examples";

/**
 * The API reference of every component, read from the code and written as one JSON file the docs
 * pages render (`<ApiReference>`, `<RuntimeTabs>`):
 *
 * - props, callbacks, parts, state attributes, roles and keys from Core's specification
 *   (`@weiui/core/spec`), with the JSDoc of each option some runtime takes;
 * - the props of purely visual components, and those a component's React type adds, from the React
 *   types through the TypeScript compiler API (`ReactProps.declared`);
 * - the keyboard behavior and what every runtime guarantees from the behavior scenarios;
 * - copyable examples from the page, portable templates and Elements anatomy.
 */

const APP_ROOT = process.cwd();
const REPO_ROOT = join(APP_ROOT, "..", "..");
const PAGES_ROOT = join(APP_ROOT, "src", "app");
export const API_REFERENCE_FILE = join(APP_ROOT, "src", "generated", "api-reference.json");

/** Core's plumbing: runtimes fill these in, no consumer sets them. */
const INTERNAL_OPTIONS = new Set(["id", "component"]);

/** Exports that stand for several: the charts of `Chart`. */
export const MEMBER_EXPORTS: Readonly<Record<string, readonly string[]>> = {
  Chart: ["BarChart", "LineChart", "AreaChart", "PieChart", "DonutChart", "RadarChart"],
};

/** Every `<ApiReference component="X" />` of the pages: the exports (not only registry components) to describe. */
export function referencedNames(root = PAGES_ROOT): string[] {
  const names = new Set<string>();
  const walk = (dir: string): void => {
    for (const entry of readdirSync(dir)) {
      const full = join(dir, entry);
      if (statSync(full).isDirectory()) walk(full);
      else if (entry.endsWith(".mdx"))
        for (const match of readFileSync(full, "utf8").matchAll(
          /<ApiReference\s+component="([^"]+)"/g,
        ))
          if (match[1]) names.add(match[1]);
    }
  };
  if (existsSync(root)) walk(root);
  return [...names].sort();
}

// ---------------------------------------------------------------------------------------------
// Descriptions

/** `defaultValue` as words: "default value". */
function words(name: string): string[] {
  return name
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/([A-Z]+)([A-Z][a-z])/g, "$1 $2")
    .toLowerCase()
    .split(/\s+/);
}

const SENTENCE_END = /[.!?`)]$/;

/**
 * A description for a prop whose declaration has none: made from its name and type, and no more
 * than they say. Every one is a JSDoc comment the owner of the code should write.
 */
export function fallbackDescription(name: string, type: string): string {
  const parts = words(name);
  const phrase = parts.join(" ");
  if (/^on[A-Z]/.test(name)) {
    const event = parts.slice(1);
    if (event.at(-1) === "change")
      return `Called when the ${event.slice(0, -1).join(" ")} changes.`;
    return `Called on ${event.join(" ")}.`;
  }
  if (parts[0] === "default" && parts.length > 1)
    return `The initial ${parts.slice(1).join(" ")}, for use without an owner holding it.`;
  if (/^(is|has|can|should)$/.test(parts[0] ?? "") && parts.length > 1)
    return `Whether it ${parts.join(" ")}.`;
  if (type === "boolean") return `Whether ${phrase} applies.`;
  const literals = [...type.matchAll(/"([^"]+)"/g)].map((m) => m[1]);
  if (literals.length > 1 && /^("[^"]+"\s*\|\s*)*"[^"]+"$/.test(type.replace(/\s+/g, " ").trim()))
    return `The ${phrase}: one of ${literals.map((l) => `\`${l}\``).join(", ")}.`;
  if (type === "number") return `The ${phrase}, a number.`;
  if (type === "string") return `The ${phrase}, a string.`;
  if (/^readonly .*\[\]$|\[\]$/.test(type)) return `The ${phrase}, a list.`;
  if (/=>/.test(type)) return `The ${phrase}, a function.`;
  return `The ${phrase}.`;
}

// ---------------------------------------------------------------------------------------------
// Props

/** A prop before its description is settled. */
type Draft = Omit<ApiProp, "fallback">;

function finish(prop: Draft): ApiProp {
  if (prop.description.trim() !== "") {
    const description = prop.description.trim();
    return {
      ...prop,
      description: SENTENCE_END.test(description) ? description : `${description}`,
    };
  }
  return { ...prop, description: fallbackDescription(prop.name, prop.type), fallback: true };
}

// TSDoc remarks explain API usage without changing the short descriptions in
// the serialized controller contract and the default GenUI model schema.
function controllerRemarks() {
  const { checker, lookup } = controllerDeclarations(join(REPO_ROOT, "packages/core"));
  const byFactory = new Map<string, Map<string, string>>();
  return (factory: string, name: string) => {
    let notes = byFactory.get(factory);
    if (!notes) {
      notes = new Map();
      const parameter = lookup(factory).signature.parameters[0];
      if (parameter)
        for (const symbol of checker.getPropertiesOfType(
          checker.getNonNullableType(checker.getTypeOfSymbol(parameter)),
        )) {
          const note = symbol.getJsDocTags(checker).find((tag) => tag.name === "remarks");
          if (note) notes.set(symbol.name, ts.displayPartsToString(note.text).trim());
        }
      byFactory.set(factory, notes);
    }
    return notes.get(name);
  };
}

function specProps(
  specs: readonly ComponentSpec[],
  remarks: ReturnType<typeof controllerRemarks>,
): Draft[] {
  const seen = new Set<string>();
  const out: Draft[] = [];
  for (const spec of specs)
    for (const option of spec.options) {
      if (INTERNAL_OPTIONS.has(option.name) || seen.has(option.name)) continue;
      seen.add(option.name);
      out.push({
        name: option.name,
        type: plainType(option.type),
        optional: option.optional,
        ...(option.default === undefined ? {} : { default: option.default }),
        description: [option.description, remarks(spec.factory, option.name)]
          .filter(Boolean)
          .join(" ")
          .replace(/\s+/g, " "),
        source: "specification",
      });
    }
  return out;
}

const REACT_COMPONENTS = join(REPO_ROOT, "packages", "react", "src", "components");
let defaultsIndex: Map<string, Map<string, string>> | undefined;

/**
 * The defaults a React component's source gives its props where it destructures them
 * (`variant = "solid"`): by exported component name, then prop. Read with the compiler API, so a
 * default is what the component does, not what a page says it does.
 */
export function sourceDefaults(name: string): Map<string, string> | undefined {
  if (!defaultsIndex) {
    defaultsIndex = new Map();
    const files: string[] = [];
    const walk = (dir: string): void => {
      for (const entry of readdirSync(dir)) {
        const full = join(dir, entry);
        if (statSync(full).isDirectory()) walk(full);
        else if (entry.endsWith(".tsx") && !/\.(test|stories)\./.test(entry)) files.push(full);
      }
    };
    if (existsSync(REACT_COMPONENTS)) walk(REACT_COMPONENTS);
    for (const file of files) {
      const source = ts.createSourceFile(
        file,
        readFileSync(file, "utf8"),
        ts.ScriptTarget.Latest,
        true,
      );
      const read = (node: ts.Node, owner: string): void => {
        if (ts.isObjectBindingPattern(node) && ts.isParameter(node.parent)) {
          const found = defaultsIndex?.get(owner) ?? new Map<string, string>();
          for (const element of node.elements)
            if (element.initializer && ts.isIdentifier(element.name)) {
              const key = element.propertyName?.getText(source) ?? element.name.text;
              const text = element.initializer.getText(source).replace(/\s+/g, " ");
              if (text.length <= 48 && !found.has(key)) found.set(key, text);
            }
          defaultsIndex?.set(owner, found);
          return;
        }
        ts.forEachChild(node, (child) => read(child, owner));
      };
      for (const statement of source.statements) {
        if (ts.isVariableStatement(statement))
          for (const declaration of statement.declarationList.declarations)
            if (ts.isIdentifier(declaration.name) && /^[A-Z]/.test(declaration.name.text))
              read(declaration, declaration.name.text);
        if (
          ts.isFunctionDeclaration(statement) &&
          statement.name &&
          /^[A-Z]/.test(statement.name.text)
        )
          read(statement, statement.name.text);
      }
    }
  }
  return defaultsIndex.get(name);
}

function reactToProp(prop: DeclaredProp, owner: string): Draft {
  const fromSource = prop.default === undefined ? sourceDefaults(owner)?.get(prop.name) : undefined;
  const fallback = prop.default ?? fromSource;
  return {
    name: prop.name,
    type: prop.type,
    optional: prop.optional,
    ...(fallback === undefined ? {} : { default: fallback }),
    description: prop.description,
    source: "react",
  };
}

// ---------------------------------------------------------------------------------------------
// Scenarios and examples

/** The scenarios of a component, matched by the specification's name. */
function scenariosOf(name: string, specNames: readonly string[]) {
  const wanted = new Set([name.toLowerCase(), ...specNames.map((n) => n.toLowerCase())]);
  return behaviorScenarios.find((entry) => wanted.has(entry.component.toLowerCase()));
}

const kebab = (name: string) =>
  name
    .replace(/([a-z0-9])([A-Z])/g, "$1-$2")
    .replace(/([A-Z])([A-Z][a-z])/g, "$1-$2")
    .toLowerCase();

/** The fenced blocks of a README: language and body. */
function fencedBlocks(markdown: string): { language: string; body: string }[] {
  return [...markdown.replace(/\r\n/g, "\n").matchAll(/```([a-z]*)\n([\s\S]*?)```/g)].map((m) => ({
    language: m[1] ?? "",
    body: (m[2] ?? "").replace(/\n+$/, ""),
  }));
}

const readme = (runtime: ApiRuntime) => {
  const file = join(REPO_ROOT, "packages", runtime, "README.md");
  return existsSync(file) ? readFileSync(file, "utf8") : "";
};

/** The first README example that uses the component's tag: the block, or its one-line elements. */
export function readmeExample(runtime: ApiRuntime, name: string, text = readme(runtime)) {
  const tag =
    runtime === "elements"
      ? new RegExp(`<wui-${kebab(name)}[\\s>/]`)
      : new RegExp(`<${name}[\\s>/]`);
  for (const block of fencedBlocks(text)) {
    if (!["html", "vue", "svelte"].includes(block.language) || !tag.test(block.body)) continue;
    const lines = block.body.split("\n");
    const oneLiners = lines.every((line) => /^<([a-z-]+)[\s>].*<\/\1>$/.test(line.trim()));
    const code = oneLiners ? lines.filter((line) => tag.test(line)).join("\n") : block.body;
    return { code, language: block.language };
  }
  return undefined;
}

type FixtureTable = Partial<Record<string, ApiExample>>;

/**
 * Elements: each family's example (`scripts/examples.ts`, by family name), printed from the
 * family's anatomy as a page writes it — the HTML and the script that sets its complex properties
 * (`scripts/markup.ts`). The README shows the same, and a family's first behavior fixture mounts it.
 */
async function elementsExamples(): Promise<FixtureTable> {
  const scripts = join(REPO_ROOT, "packages", "elements", "scripts");
  const paths = ["examples.ts", "markup.ts", "anatomy.generated.ts"].map((file) =>
    join(scripts, file),
  );
  if (!paths.every((path) => existsSync(path))) return {};
  const [examplesModule, markupModule, anatomyModule] = (await Promise.all(
    paths.map((path) => import(pathToFileURL(path).href)),
  )) as [
    { examples?: Readonly<Record<string, unknown>> },
    {
      printMarkup?: (anatomies: unknown, example: unknown) => unknown;
      pageOf?: (printed: unknown) => string;
    },
    { anatomies?: unknown },
  ];
  const { printMarkup, pageOf } = markupModule;
  if (!printMarkup || !pageOf || !anatomyModule.anatomies) return {};
  const out: FixtureTable = {};
  for (const [name, example] of Object.entries(examplesModule.examples ?? {}))
    out[name] = {
      code: pageOf(printMarkup(anatomyModule.anatomies, example)),
      language: "html",
      origin: `the Elements runtime's example of \`${name}\`, printed from its anatomy`,
    };
  return out;
}

// ---------------------------------------------------------------------------------------------
// Build

export async function buildApiReference(): Promise<ApiReferenceData> {
  const exportsByPath = new Map<string, Set<string>>();
  const matrix = runtimeMatrix(undefined, exportsByPath);
  const react = new ReactProps();
  const remarks = controllerRemarks();
  const wanted = new Set([...componentRegistry.map((entry) => entry.name), ...referencedNames()]);
  const components: Record<string, ApiComponent> = {};
  /** The prop names a consumer can use, by component: React's here, the other runtimes' below. */
  const usable = new Map<string, Set<string>>();

  for (const name of [...wanted].sort()) {
    const entry = componentRegistry.find((each) => each.name === name);
    const specs = entry?.component === undefined ? [] : specsOfComponent(entry.component);
    const facts = entry ? componentFacts(name) : undefined;
    const spec = specProps(specs, remarks);
    const taken = new Set(spec.map((prop) => prop.name));
    const declared = react.declared(name).map((prop) => reactToProp(prop, name));
    const byName = new Map(declared.map((prop) => [prop.name, prop]));
    usable.set(name, new Set(byName.keys()));
    // A runtime can supply a required controller option on the caller's behalf.
    const merged = spec.map((prop) => {
      const react = byName.get(prop.name);
      if (!react) return prop;
      return {
        ...prop,
        type: react.type,
        optional: react.optional,
        description: prop.description || react.description,
        ...(prop.default === undefined && react.default !== undefined
          ? { default: react.default }
          : {}),
      };
    });
    const own = declared.filter((prop) => !taken.has(prop.name));
    const props = [...merged, ...own].map(finish);

    // Parts: the specification's details, in the order of the tree the registry shows.
    const detail = new Map<string, ComponentSpec["parts"][number]>();
    for (const each of specs)
      for (const part of each.parts)
        if (!part.unmarked && !detail.has(part.name)) detail.set(part.name, part);
    const order: { name: string; depth: number }[] = [];
    const walk = (nodes: NonNullable<typeof facts>["parts"], depth: number): void => {
      for (const node of nodes) {
        order.push({ name: node.name, depth });
        walk(node.children, depth + 1);
      }
    };
    walk(facts?.parts ?? [], 0);
    const parts: ApiPart[] = order.map(({ name: part, depth }) => {
      const found = detail.get(part);
      const jsx = partTag(name, part);
      const partProps =
        part === "root" || !react.has(jsx)
          ? []
          : react.declared(jsx).map((prop) => finish(reactToProp(prop, jsx)));
      return {
        name: part,
        jsx,
        depth,
        roles: [...(found?.roles ?? [])],
        attributes: (found?.attributes ?? []).map((attribute) => ({
          name: attribute.name,
          ...(attribute.values ? { values: [...attribute.values] } : {}),
        })),
        listeners: [...(found?.listeners ?? [])],
        props: partProps,
      };
    });

    const members: ApiMember[] = (MEMBER_EXPORTS[name] ?? []).map((member) => ({
      name: member,
      props: react.declared(member).map((prop) => finish(reactToProp(prop, member))),
    }));

    const scenarios = scenariosOf(
      name,
      specs.map((each) => each.name),
    );
    const scenarioList: ApiScenario[] = (scenarios?.scenarios ?? []).map((scenario) => ({
      id: scenario.id,
      title: scenario.title,
    }));

    components[name] = {
      name,
      registered: entry !== undefined,
      ...(entry ? { status: entry.status, portability: entry.portability } : {}),
      runtimes: entry
        ? RUNTIMES.filter((runtime) => matrix[name]?.[runtime]?.support !== "missing")
        : [],
      importPath: IMPORT_SUBPATHS[reactExport(name)] ?? "@weiui/react",
      specified: facts?.specified ?? false,
      props,
      parts,
      keyboard: specs.flatMap((each) =>
        (each.facts.keyboard ?? []).map((key) => ({
          part: key.part,
          keys: [...key.keys],
          effect: key.effect,
        })),
      ),
      scenarios: scenarioList,
      members,
    };
  }

  const bindings = runtimeBindings(
    components,
    (component, runtime, part) => {
      const entry = matrix[component]?.[runtime];
      if (!entry || entry.support === "missing") throw new Error(`No entry for ${component}`);
      return exportsByPath.get(entry.importPath)?.has(part) ?? false;
    },
    (part) => react.of(part),
  );
  // Core also has options every runtime fills in itself (the scheduler, the announcer).
  for (const component of Object.values(components)) {
    const names = usable.get(component.name) ?? new Set<string>();
    for (const part of Object.values(bindings[component.name] ?? {}).flat()) {
      for (const field of part.fields) names.add(field.name).add(field.source);
      for (const event of part.events) names.add(event);
      for (const slot of part.slots) names.add(slot.name);
    }
    component.props = component.props.filter((prop) => names.has(prop.name));
  }
  const html = elementExamples(await elementsExamples(), matrix, bindings);
  const records = new Map(buildRegistryRecords().map((record) => [record.name, record]));
  const examples: ApiReferenceData["examples"] = {};
  for (const [name, component] of Object.entries(components)) {
    if (!component.registered) continue;
    const found: Partial<Record<ApiRuntime, ApiExample>> = {};
    for (const runtime of component.runtimes) {
      if (runtime === "react") {
        const sample = reactExample(name, records.get(name)?.examples[0]?.code);
        const entry = matrix[name]?.react;
        if (!entry || entry.support === "missing")
          throw new Error(`Missing React export for ${name}`);
        const directive = sample.code.match(/^["']use client["'];?\s*/)?.[0] ?? "";
        found.react = {
          ...sample,
          code:
            directive +
            styles(entry.importPath.endsWith("/ai")) +
            "\n" +
            sample.code.slice(directive.length),
        };
      } else if (runtime === "elements") {
        const sample = html[name];
        if (!sample) throw new Error(`No HTML for ${name}`);
        found.elements = sample;
      } else found[runtime] = templateExample(name, runtime, matrix);
    }
    examples[name] = found;
  }

  const fallbackNames: Record<string, string[]> = {};
  const note = (owner: string, props: readonly ApiProp[]): void => {
    const names = props.filter((prop) => prop.fallback).map((prop) => prop.name);
    if (names.length > 0) fallbackNames[owner] = [...(fallbackNames[owner] ?? []), ...names];
  };
  for (const component of Object.values(components)) {
    note(component.name, component.props);
    for (const part of component.parts) note(part.jsx, part.props);
    for (const member of component.members) note(member.name, member.props);
  }
  const fallbackDescriptions = Object.values(fallbackNames).reduce(
    (sum, list) => sum + list.length,
    0,
  );
  return {
    matrix,
    bindings,
    components,
    examples,
    fallbackDescriptions,
    fallbackNames,
  };
}

/** Writes the data (under the published package names, as every page shows them). */
export async function writeApiReference(path = API_REFERENCE_FILE): Promise<ApiReferenceData> {
  const data = await buildApiReference();
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, publicText(`${JSON.stringify(data, null, 2)}\n`), "utf8");
  return data;
}

const isMain = process.argv[1]?.replace(/\\/g, "/").endsWith("scripts/build-api-reference.ts");
if (isMain) {
  const data = await writeApiReference();
  const examples = Object.values(data.examples).reduce(
    (sum, each) => sum + Object.keys(each).length,
    0,
  );
  console.log(
    `Wrote the API reference of ${Object.keys(data.components).length} components (${examples} runtime examples, ${data.fallbackDescriptions} fallback descriptions) to ${relative(APP_ROOT, API_REFERENCE_FILE)}`,
  );
}
