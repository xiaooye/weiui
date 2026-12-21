/**
 * Source inventory. Run pnpm exec tsx scripts/component-contracts.ts [--component Tabs] [--part TabsTrigger] [--out path].
 * Read the native declarations, not the generator's predictions of its own output.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import ts from "typescript";
import { blueprintFiles, planBlueprints } from "../packages/core/src/blueprint";
import { coreTypes } from "../packages/core/src/blueprint/core-types";
import { componentRegistry } from "../packages/core/src/registry";
import { componentSpecs as specs } from "../packages/core/src/spec";
import { controllerDeclarations } from "./lib/controller-declarations";
import { focusFacts, keyboardFacts } from "./lib/keyboard";
import { methodFacts } from "./lib/method-facts";
import { nativeDeclarations } from "./lib/native-declarations";
import { optionFacts, partFacts } from "./lib/option-facts";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const core = join(root, "packages/core");
const plans = planBlueprints(Object.values(blueprintFiles), specs, coreTypes(core).kinds);
const { checker, lookup } = controllerDeclarations(core);
const { values } = parseArgs({
  options: { component: { type: "string" }, part: { type: "string" }, out: { type: "string" } },
});
const location = (node: ts.Node) => {
  const file = node.getSourceFile();
  return (
    relative(root, file.fileName).replaceAll("\\", "/") +
    ":" +
    (file.getLineAndCharacterOfPosition(node.getStart()).line + 1)
  );
};
const runtimes = ["react", "svelte", "vue", "elements"] as const;
type Runtime = (typeof runtimes)[number];
type Row = {
  runtime: Runtime;
  part: string;
  name: string;
  type: string;
  optional: boolean | null;
  source: string;
  kind: string;
};
const inheritedId = new Map<string, string>();
const declarations = new Map<string, Row[]>();
function add(row: Row) {
  let rows = declarations.get(row.part);
  if (!rows) {
    rows = [];
    declarations.set(row.part, rows);
  }
  rows.push(row);
}
for (const row of nativeDeclarations(root)) add(row);
function readProps(runtime: "react" | "svelte", path: string) {
  const file = join(root, path);
  if (!existsSync(file)) return;
  const src = ts.createSourceFile(file, readFileSync(file, "utf8"), ts.ScriptTarget.Latest, true);
  for (const node of src.statements) {
    if (!ts.isInterfaceDeclaration(node) || !node.name.text.endsWith("Props")) continue;
    if (
      runtime === "react" &&
      node.heritageClauses?.some(
        (c) => /ComponentProps|HTMLAttributes/.test(c.getText()) && !/["']id["']/.test(c.getText()),
      )
    )
      inheritedId.set(node.name.text.slice(0, -5), location(node));
    for (const member of node.members) {
      if (!ts.isPropertySignature(member) || !member.type) continue;
      add({
        runtime,
        part: node.name.text.slice(0, -5),
        name: member.name.getText().replace(/^["']|["']$/g, ""),
        type: member.type.getText().replace(/\s+/g, " "),
        optional: !!member.questionToken,
        source: location(member),
        kind: "prop",
      });
    }
  }
}
const dash = (name: string) => name.replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase();
const upper = (name: string) => name.charAt(0).toUpperCase() + name.slice(1);
const origins = (list: ts.Symbol[]) =>
  new Map(
    list.map((sym) => {
      const origin = sym.valueDeclaration ?? sym.declarations?.[0];
      if (!origin) throw Error(`Missing declaration for ${sym.name}`);
      return [sym.name, location(origin)] as const;
    }),
  );
const controllers = specs.map((spec) => {
  const { signature, declaration } = lookup(spec.factory);
  const [options] = signature.parameters;
  const fields = origins(
    options ? checker.getNonNullableType(checker.getTypeOfSymbol(options)).getProperties() : [],
  );
  const defaults = optionFacts(declaration, checker, spec);
  const reach = methodFacts(declaration, checker, spec, plans, location);
  const methods = origins(signature.getReturnType().getProperties());
  return {
    ...spec,
    source: location(declaration),
    keyboard: keyboardFacts(declaration, checker),
    options: spec.options.map((o) => {
      const fallback = defaults[o.name];
      if (!fallback) throw new Error("Missing option analysis for " + spec.name + "." + o.name);
      return { ...o, source: fields.get(o.name), fallback };
    }),
    methods: spec.methods.map((m) => ({ ...m, source: methods.get(m.name), ...reach.get(m.name) })),
  };
});
// Compare declaration spellings only. Keep both raw strings in the report.
function normalized(type: string, content: string) {
  return type
    .replace(/^\|\s*/, "")
    .replace(/\bCore([A-Z])/g, "$1")
    .replace(/\bContent\b/g, content)
    .replace(/,\s*\)/g, ")")
    .replace(/\s/g, "")
    .replace(/\|undefined$/, "")
    .replace(/^\((\(.*\)=>.+)\)$/, "$1");
}
const sources = new Map(Object.entries(blueprintFiles).map(([path, b]) => [b.name, { path, b }]));
const components = plans.map((p) => {
  const entry = sources.get(p.name);
  if (!entry) throw Error(p.name);
  const rootName = p.parts.find((part) => part.root)?.name ?? p.name;
  const blueprint = `packages/core/src/blueprint/components/${entry.path}.ts`;
  const registry = componentRegistry.find((c) => c.name === rootName);
  readProps(
    "react",
    "packages/react/src/" +
      (p.entry === "ai" ? "ai/" : "") +
      "components/" +
      p.name +
      "/" +
      p.name +
      ".tsx",
  );
  readProps("svelte", `packages/svelte/src/components/${p.name}/types.ts`);
  const parts = p.parts.map((part) => {
    const rows = declarations.get(part.name) ?? [];
    const host = declarations.get(rootName) ?? [];
    const props = part.props.map((prop) => {
      const names = {
        react: prop.name,
        svelte: prop.name,
        vue: prop.model === "value" ? "modelValue" : prop.name,
        elements: prop.hostName ?? prop.name,
      };
      const links = runtimes.map((runtime) => {
        let name = names[runtime];
        const model = part.models.find((m) => prop.name === `default${upper(m.name)}`);
        if (runtime === "elements" && model) name = model.name;
        if (runtime === "elements" && part.asks?.[prop.name]) name = dash(prop.name.slice(2));
        const pool = runtime === "elements" && part.asks?.[prop.name] ? host : rows;
        const found = pool.filter(
          (r) =>
            r.runtime === runtime &&
            [name, ...(runtime === "elements" ? [dash(name), `data-${dash(name)}`] : [])].includes(
              r.name,
            ),
        );
        const inherited =
          runtime === "react" && name === "id" && !found.length
            ? inheritedId.get(part.name)
            : undefined;
        if (inherited)
          found.push({
            runtime,
            part: part.name,
            name,
            type: "string | undefined",
            optional: true,
            source: inherited,
            kind: "inherited",
          });
        const via = inherited
          ? "inherited DOM id"
          : runtime === "elements" && model
            ? "initial value through model"
            : runtime === "elements" && part.asks?.[prop.name]
              ? "cancelable host event"
              : found.some((f) => f.kind === "provided")
                ? "parent-provided value"
                : prop.model && runtime === "vue"
                  ? "v-model"
                  : undefined;
        const content =
          runtime === "react" ? "ReactNode" : runtime === "vue" ? "VNodeChild" : "string";
        const differences = found.flatMap((f) => {
          if (f.kind !== "prop") return [];
          const issues: string[] = [];
          const rich =
            runtime === "react"
              ? "string | ReactNode"
              : runtime === "svelte"
                ? "string | Snippet"
                : undefined;
          if (
            ![prop.type.ts, prop.generic?.ts, prop.named].some(
              (t) => t && normalized(t, content) === normalized(f.type, "Content"),
            ) &&
            !(prop.type.ts === "string" && rich === f.type)
          )
            issues.push("type");
          if (runtime !== "elements" && f.optional === prop.required) issues.push("optional");
          return issues;
        });
        if (!found.length) differences.push("missing");
        return { runtime, name, via, found, differences };
      });
      return {
        name: prop.name,
        type: prop.type.ts,
        optional: !prop.required,
        default: prop.default,
        generic: prop.generic?.ts,
        alias: prop.named,
        links,
      };
    });
    const events = [
      ...part.models.map((m) => ({
        name: m.change ?? `on${upper(m.name)}Change`,
        vue: `update:${m.name === "value" ? "modelValue" : m.name}`,
        event: `${m.name}Change`,
      })),
      ...part.events.map((e) => ({ name: `on${upper(e)}`, vue: e, event: e })),
    ];
    const listeners = events.map((e) => ({
      ...e,
      declarations: [
        ...rows,
        ...(part.root ? [] : host.filter((r) => r.runtime === "elements")),
      ].filter((r) =>
        r.runtime === "elements"
          ? r.kind === "event" && [e.event, dash(e.event)].includes(r.name)
          : r.runtime === "vue"
            ? r.kind === "emit" && r.name === e.vue
            : r.name === e.name,
      ),
    }));
    return {
      name: part.name,
      part: part.specPart,
      anatomy: partFacts(
        p,
        part,
        specs.find((s) => s.name === p.controller?.spec),
      ),
      preset: entry.b.parts[part.name]?.preset?.part,
      props,
      events: listeners,
      rows,
    };
  });
  return {
    name: p.name,
    blueprint,
    frameworks: registry?.frameworks,
    focus: focusFacts(p),
    controller: p.controller?.spec,
    options: controllers
      .find((s) => s.name === p.controller?.spec)
      ?.options.map((o) => ({
        name: o.name,
        binding:
          p.options.find((opt) => opt.name === o.name) ??
          p.provided?.find((opt) => opt.option === o.name) ??
          entry.b.options?.[o.name],
      })),
    parts,
  };
});
const selected = components
  .filter(
    (c) =>
      (!values.component || [c.name, c.controller].includes(values.component)) &&
      (!values.part || c.parts.some((p) => [p.name, p.part].includes(values.part))),
  )
  .map((c) => ({
    ...c,
    parts: c.parts.filter((p) => !values.part || [p.name, p.part].includes(values.part)),
  }));
const report = {
  controllers: controllers.filter(
    (s) =>
      (!values.component && !values.part) ||
      s.name === values.component ||
      selected.some((c) => c.controller === s.name),
  ),
  components: selected,
};
if ((values.part && !selected.length) || (!selected.length && !report.controllers.length))
  throw new Error(
    "No matching component or part. Use a registered component, controller or part name.",
  );
const included = report.components.flatMap((c) => c.parts);
const options = report.controllers.flatMap((controller) => controller.options);
const unresolved = options.filter((option) => option.fallback.status === "unresolved");
const fields = included.flatMap((p) => p.props);
const publicMethods = report.controllers.flatMap((c) => c.methods);
const summary = {
  options: options.length,
  defaults: {
    explicit: options.filter((o) => o.fallback.status === "explicit").length,
    conditional: options.filter((o) => o.fallback.status === "conditional").length,
    absent: options.filter((o) => o.fallback.status === "no-default").length,
    unresolved: unresolved.length,
    unverifiedDeclarations: unresolved.filter((o) => o.fallback.declaredDefault !== undefined)
      .length,
    forwarded: options.filter((o) => o.fallback.fallbacks.some((f) => f.via?.length)).length,
  },
  methods: publicMethods.length,
  listenerReachable: publicMethods.filter((m) => m.uses?.some((u) => u.kind === "listener")).length,
  otherReferences: publicMethods.filter((m) => m.reason && m.uses?.length).length,
  noReference: publicMethods.filter((m) => !m.uses?.length).length,
  controllers: report.controllers.length,
  components: report.components.length,
  parts: included.length,
  properties: fields.length,
  events: included.reduce((total, p) => total + p.events.length, 0),
  differences: included.flatMap((p) =>
    p.props.flatMap((q) =>
      q.links
        .filter((l) => l.differences.length)
        .map((l) => ({ part: p.name, prop: q.name, runtime: l.runtime, issues: l.differences })),
    ),
  ),
  missingListeners: included.flatMap((p) =>
    p.events.flatMap((e) =>
      runtimes
        .filter((r) => !e.declarations.some((d) => d.runtime === r))
        .map((runtime) => ({ part: p.name, event: e.name, runtime })),
    ),
  ),
};
const output = `${JSON.stringify({ summary, ...report }, null, 2)}\n`;
if (values.out) writeFileSync(values.out, output);
else process.stdout.write(output);
