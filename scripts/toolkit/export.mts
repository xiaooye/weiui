import { createHash } from "node:crypto";
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { parseArgs } from "node:util";
import ts from "typescript";
import { blueprints, planBlueprints } from "../../packages/core/src/blueprint";
import { coreTypes } from "../../packages/core/src/blueprint/core-types";
import { publicText } from "../../packages/core/src/distribution";
import { componentSpecs } from "../../packages/core/src/spec";
import { diagnosticEntries } from "../../packages/mcp/src/diagnostics-table";
import { componentRegistry } from "../../packages/ui/dist/ui/core/registry.js";
import { blocks, frameworks, locales, project } from "../blocks/export.mjs";
import { atlas } from "./atlas.mjs";
import { editors } from "./editors.mjs";
import { writeExamples } from "./examples.mjs";
import { mappings } from "./mapping.mjs";
import { themes as exportThemes } from "./themes.mjs";

const ui = "packages/ui/dist/ui";
const read = (path: string) => JSON.parse(readFileSync(path, "utf8"));
const pkg = read(join(ui, "package.json"));
const cem = read(join(ui, "elements/custom-elements.json"));
const themes = {
  light: read(join(ui, "tokens/tokens.dtcg.json")),
  dark: read(join(ui, "tokens/tokens.dtcg.dark.json")),
};
const plans = planBlueprints(blueprints, componentSpecs, coreTypes("packages/core").kinds);
const examples = blocks.flatMap((name) =>
  frameworks.flatMap((runtime) =>
    locales.map((locale) => {
      // Keep localized guidance in the fingerprinted example, loaded only on request.
      const { integration: _integration, ...record } = JSON.parse(
        project(name, runtime, locale)["block.json"],
      );
      return record;
    }),
  ),
);
const upper = (key: string) => key.charAt(0).toUpperCase() + key.slice(1);
function slots(tree: unknown, names = new Set<string>()) {
  if (tree && typeof tree === "object") {
    if ("$" in tree && tree.$ === "slot") names.add("name" in tree ? String(tree.name) : "default");
    for (const child of Object.values(tree)) slots(child, names);
  }
  return [...names];
}
const components = componentRegistry.map((entry) => {
  const { name } = entry;
  const doc = read("apps/docs/public/registry/" + name + ".json");
  const plan = plans.find((p) => p.parts.some((part) => part.root && part.name === name));
  const nativeName = plan?.name ?? name;
  const element = cem.modules
    .flatMap((m) => m.declarations)
    .find((d) => d.name === "Wui" + nativeName + "Element");
  const gaps: string[] = [];
  if (!plan) gaps.push(entry.notes ?? "Handwritten component without a render plan");
  if (!element) gaps.push("No custom element");
  if (!doc.docs) gaps.push("No component-specific documentation URL");
  if (!doc.examples.length) gaps.push("No registry snippet");
  if (
    doc.name !== name ||
    !!element !== entry.frameworks.elements ||
    (!plan && name !== "Portal" && entry.status !== "ecosystem")
  )
    throw Error("Inconsistent component metadata for " + name);
  const imports: Record<string, { path: string; symbols: string[] }> = Object.fromEntries(
    frameworks
      .filter((f) => entry.frameworks[f])
      .map((f) => {
        const path =
          f === "react" ? doc.importPath : pkg.name + "/" + f + (plan?.entry === "ai" ? "/ai" : "");
        if (!Object.hasOwn(pkg.exports, path.replace(pkg.name, ".")))
          throw Error("Unknown entry " + path);
        return [
          f,
          {
            path,
            symbols:
              f === "elements"
                ? ["define" + nativeName]
                : entry.status === "ecosystem"
                  ? doc.exports
                  : (plan?.parts.map((part) => part.name) ?? [name]),
          },
        ];
      }),
  );
  const parts =
    plan?.parts.map((p) => ({
      name: p.name,
      root: p.root,
      variants: p.variants ?? {},
      slots: slots(p.render),
      props: p.props.map((prop) => ({
        name: prop.name,
        type: prop.type.ts,
        required: prop.required,
        description: prop.description,
        vue: prop.model === "value" ? "modelValue" : prop.name,
        elements: prop.hostName ?? prop.name,
      })),
      events: [
        ...p.models.map((m) => ({
          handler: m.change ?? "on" + upper(m.name) + "Change",
          vue: "update:" + (m.name === "value" ? "modelValue" : m.name),
        })),
        ...p.events.map((event) => ({ handler: "on" + upper(event), vue: event })),
      ],
    })) ?? [];
  return {
    ...entry,
    id: "weiui/" + name,
    anatomy: entry.parts,
    parts,
    description: doc.description || element?.description,
    docs: doc.docs,
    accessibility: doc.accessibility,
    semantics: componentSpecs
      .filter((spec) => plan?.component && spec.component === plan.component)
      .flatMap((spec) =>
        spec.parts
          .map((part) => ({
            controller: spec.name,
            part: part.name,
            roles: part.roles,
            aria: part.attributes.map((a) => a.name).filter((a) => a.startsWith("aria-")),
          }))
          .filter((part) => part.roles.length || part.aria.length),
      ),
    imports,
    element,
    snippets: doc.examples,
    examples: examples
      .filter((e) => e.components.includes(name))
      .map((e) => [e.name, e.runtime, e.locale].join("/")),
    gaps,
  };
});
const data = {
  schemaVersion: 1,
  version: pkg.version,
  package: pkg.name,
  themes,
  components,
  examples,
};

function publicNames() {
  const entries = new Map(
    components.flatMap((c) =>
      Object.values(c.imports).map(
        ({ path }) => [path, resolve(ui, pkg.exports[path.replace(pkg.name, ".")].types)] as const,
      ),
    ),
  );
  const program = ts.createProgram([...entries.values()], {
    module: ts.ModuleKind.NodeNext,
    skipLibCheck: true,
    noLib: true,
    types: [],
  });
  const checker = program.getTypeChecker();
  const available = new Map(
    [...entries].map(([path, file]) => {
      const source = program.getSourceFile(file);
      const module = source && checker.getSymbolAtLocation(source);
      if (!module) throw Error("Cannot read " + file);
      return [path, new Set(checker.getExportsOfModule(module).map((s) => s.name))] as const;
    }),
  );
  for (const c of components)
    for (const { path, symbols } of Object.values(c.imports)) {
      for (const symbol of [...symbols])
        if (!available.get(path)?.has(symbol)) {
          if (symbol === c.name || symbols.length === 1)
            throw Error("Missing root export " + path + " " + symbol);
          c.gaps.push(path + " does not separately export " + symbol);
          symbols.splice(symbols.indexOf(symbol), 1);
        }
    }
}
publicNames();
const index = {
  ...data,
  fingerprint: createHash("sha256").update(JSON.stringify(data)).digest("hex"),
};
const { values } = parseArgs({ options: { out: { type: "string" } } });
if (!values.out) throw Error("Pass --out with a new directory");
const out = resolve(values.out);
mkdirSync(out);
function emit(file: string, value: unknown) {
  mkdirSync(dirname(join(out, file)), { recursive: true });
  writeFileSync(
    join(out, file),
    typeof value === "string" ? value : JSON.stringify(value, null, 2) + "\n",
    { flag: "wx" },
  );
}
emit("index.json", index);
emit(
  "diagnostics.json",
  diagnosticEntries().map(({ meaning, fix, ...entry }) => ({
    ...entry,
    meaning: publicText(meaning),
    fix: publicText(fix),
  })),
);
emit(
  "brief.mjs",
  readFileSync(new URL("./brief.mjs", import.meta.url), "utf8").replaceAll("\r\n", "\n"),
);
editors(index, emit);
const refs = exportThemes(index, emit);
atlas(index, emit, refs);
mappings(index, emit);
writeExamples(index, out);
const files = Object.fromEntries(
  readdirSync(out, { recursive: true, withFileTypes: true })
    .filter((f) => f.isFile())
    .map((f) => {
      const filename = join(f.parentPath, f.name);
      return [
        relative(out, filename).replaceAll("\\", "/"),
        createHash("sha256").update(readFileSync(filename)).digest("hex"),
      ];
    })
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)),
);
emit("manifest.json", { version: index.version, fingerprint: index.fingerprint, files });
console.log(index.version, index.fingerprint, index.components.length, index.examples.length);
