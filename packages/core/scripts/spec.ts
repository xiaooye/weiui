// The specification of every Core controller, generated from the controllers themselves.
//
//   tsx packages/core/scripts/spec.ts --write   regenerate src/spec/*.generated.ts (pnpm spec:update)
//   tsx packages/core/scripts/spec.ts --check   fail when they differ from what the code says (pnpm check:spec)
//
// Parts: each controller is created and its part methods called in the states that
// src/spec/samples.ts lists. Options and methods: the factory's TypeScript declarations, read
// with the compiler API. Stability: the registry catalog's status.
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";
import { controllerDeclarations } from "../../../scripts/lib/controller-declarations";
import * as aiControllers from "../src/ai";
import { blueprintFiles, isConfigurableVariant, planBlueprints } from "../src/blueprint";
import { coreTypes } from "../src/blueprint/core-types";
import { inspectTable } from "../src/blueprint/inspect-table";
import * as controllers from "../src/controllers";
import { componentCatalog, coreComponentOf } from "../src/registry-catalog";
import { componentFacts } from "../src/spec/facts";
import { introspect, type PartMethodInfo } from "../src/spec/introspect";
import { partParents, partVia } from "../src/spec/parents";
import { controllerSamples } from "../src/spec/samples";
import type { ComponentSpec, SpecMethod, SpecOption } from "../src/spec/types";
import { formatFiles } from "./format-files";

const core = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const repo = resolve(core, "..", "..");
const specFile = join(core, "src", "spec", "spec.generated.ts");
const partsFile = join(core, "src", "spec", "parts.generated.ts");
const inspectFile = join(core, "src", "inspect.generated.ts");
const mode = process.argv.includes("--write") ? "write" : "check";
const problems: string[] = [];

/* Which controllers there are: every `create<Name>Controller` Core exports, `@weiui/core/ai` too. */
const factories = [...Object.keys(controllers), ...Object.keys(aiControllers)]
  .filter((name) => /^create\w+Controller$/.test(name))
  .sort();
const nameOf = (factory: string) => factory.slice("create".length, -"Controller".length);
for (const factory of factories)
  if (controllerSamples[nameOf(factory)] === undefined)
    problems.push(
      `${factory} has no sample: add an entry ${nameOf(factory)} to packages/core/src/spec/samples.ts`,
    );
for (const name of Object.keys(controllerSamples))
  if (!factories.includes(`create${name}Controller`))
    problems.push(`samples.ts: ${name} names no Core controller (create${name}Controller)`);

/* The declarations' half. */
const { checker, lookup } = controllerDeclarations(core);

const flat = (text: string) => text.replace(/\s+/g, " ").trim();
const describe = (symbol: ts.Symbol) =>
  flat(ts.displayPartsToString(symbol.getDocumentationComment(checker))) || undefined;
const isOptionalParameter = (parameter: ts.Symbol) => {
  const declaration = parameter.valueDeclaration;
  return (
    declaration !== undefined &&
    ts.isParameter(declaration) &&
    (declaration.questionToken !== undefined ||
      declaration.initializer !== undefined ||
      declaration.dotDotDotToken !== undefined)
  );
};

interface Declared {
  options: SpecOption[];
  methods: SpecMethod[];
  partMethods: PartMethodInfo[];
}

function declared(factory: string): Declared {
  const { signature, declaration } = lookup(factory);

  // An option whose whole type is a type parameter (`defaultValue?: Value`) is written as what the
  // parameter may be, its constraint (`SliderValue`): the bare name says nothing to a reader of
  // the specification. A parameter inside a larger type (`readonly Item[]`) stays: the runtimes'
  // generators give it the runtime's own item type.
  const constraints = new Map<string, string>();
  for (const typeParameter of declaration.typeParameters ?? []) {
    if (typeParameter.constraint !== undefined)
      constraints.set(typeParameter.name.text, typeParameter.constraint.getText());
  }
  const constrained = (text: string): string => constraints.get(text) ?? text;

  const options: SpecOption[] = [];
  const parameter = signature.parameters[0];
  if (parameter !== undefined) {
    const type = checker.getNonNullableType(checker.getTypeOfSymbol(parameter));
    for (const option of checker.getPropertiesOfType(type)) {
      const node = option.valueDeclaration ?? option.declarations?.[0];
      const written =
        node !== undefined && ts.isPropertySignature(node) && node.type !== undefined
          ? node.type.getText()
          : checker.typeToString(checker.getTypeOfSymbol(option));
      const fallback = option.getJsDocTags(checker).find((tag) => tag.name === "default");
      const description = describe(option);
      const defaultValue = fallback && flat(ts.displayPartsToString(fallback.text));
      options.push({
        name: option.name,
        type: constrained(flat(written)),
        optional: (option.flags & ts.SymbolFlags.Optional) !== 0,
        ...(defaultValue ? { default: defaultValue } : {}),
        ...(description ? { description } : {}),
      });
    }
  }

  const methods: SpecMethod[] = [];
  const partMethods: PartMethodInfo[] = [];
  for (const member of checker.getPropertiesOfType(checker.getReturnTypeOfSignature(signature))) {
    const [call] = checker.getTypeOfSymbol(member).getCallSignatures();
    if (call === undefined || member.name === "getState" || member.name === "subscribe") continue;
    if (/^get[A-Z]\w*Props$/.test(member.name)) {
      const firstOptional = call.parameters.findIndex(isOptionalParameter);
      partMethods.push({
        name: member.name,
        required: firstOptional < 0 ? call.parameters.length : firstOptional,
        parameters: call.parameters
          .map((p) => (p.valueDeclaration ? flat(p.valueDeclaration.getText()) : p.name))
          .join(", "),
      });
    } else {
      const description = describe(member);
      methods.push({ name: member.name, ...(description ? { description } : {}) });
    }
  }
  return { options, methods, partMethods };
}

/* Both halves, controller by controller. */
const specs: ComponentSpec[] = [];
const statusOf = new Map<string, string>();
for (const name of factories.map(nameOf).sort()) {
  const sample = controllerSamples[name];
  if (sample === undefined) continue;
  try {
    const { options, methods, partMethods } = declared(`create${name}Controller`);
    const { component, parts } = introspect(name, sample, partMethods);
    specs.push({
      name,
      factory: `create${name}Controller`,
      component,
      stability: "preview",
      options,
      methods,
      parts,
      facts: componentFacts[name] ?? {},
    });
  } catch (error) {
    problems.push(error instanceof Error ? error.message : String(error));
  }
}

/* The parts of each component, every controller of it together, for the anatomy and registry. */
const componentParts = new Map<string, string[]>();
for (const spec of specs) {
  if (spec.component === null) continue;
  const parts = componentParts.get(spec.component) ?? [];
  for (const part of spec.parts)
    if (!part.unmarked && !parts.includes(part.name)) parts.push(part.name);
  componentParts.set(spec.component, parts);
}
const components = [...componentParts.keys()].sort();

/* Where each part sits: written by hand in parents.ts, checked against the parts. */
for (const [component, parents] of Object.entries(partParents)) {
  const parts = componentParts.get(component);
  if (parts === undefined) {
    problems.push(`parents.ts: ${component} names no component of the specification`);
    continue;
  }
  for (const [child, parent] of Object.entries(parents)) {
    if (!parts.includes(child)) problems.push(`parents.ts: ${component} has no part ${child}`);
    if (parent !== null && !parts.includes(parent))
      problems.push(`parents.ts: ${component}.${child} sits in ${parent}, which is not its part`);
    if (parent === child) problems.push(`parents.ts: ${component}.${child} sits in itself`);
  }
}
const parentOf = (component: string, part: string): string | null => {
  const parts = componentParts.get(component) ?? [];
  const top = parts.includes("root") ? "root" : parts[0];
  const listed = partParents[component]?.[part];
  if (listed !== undefined) return listed;
  return part === top ? null : (top ?? null);
};

/* The wrappers a part may sit in on the way to its parent: written by hand beside the parents. */
for (const [component, wrappers] of Object.entries(partVia)) {
  const parts = componentParts.get(component);
  if (parts === undefined) {
    problems.push(`parents.ts: partVia's ${component} names no component of the specification`);
    continue;
  }
  for (const [child, via] of Object.entries(wrappers)) {
    if (!parts.includes(child)) problems.push(`parents.ts: ${component} has no part ${child}`);
    for (const wrapper of via) {
      if (!parts.includes(wrapper))
        problems.push(
          `parents.ts: ${component}.${child} sits via ${wrapper}, which is not its part`,
        );
      else if (wrapper === child || parentOf(component, wrapper) !== parentOf(component, child))
        problems.push(
          `parents.ts: ${component}.${child} sits via ${wrapper}, which does not sit in its parent`,
        );
    }
  }
}

/* Stability, and what the catalog must not say by hand. */
for (const entry of componentCatalog) {
  const component = coreComponentOf(entry, components);
  if (component === undefined) continue;
  if (!componentParts.has(component))
    problems.push(
      `registry catalog: ${entry.name} names component ${component}, which no controller has`,
    );
  else if (entry.parts !== undefined)
    problems.push(
      `registry catalog: ${entry.name} lists parts by hand, but Core's ${component} controller derives them: remove them`,
    );
  if (!statusOf.has(component)) statusOf.set(component, entry.status ?? "stable");
}
const finished = specs.map((spec) => ({
  ...spec,
  parts: spec.parts.map(({ name, ...part }) =>
    spec.component === null || part.unmarked
      ? { name, ...part }
      : {
          name,
          parent: parentOf(spec.component, name),
          ...(partVia[spec.component]?.[name] === undefined
            ? {}
            : { via: partVia[spec.component]?.[name] }),
          ...part,
        },
  ),
  stability:
    spec.component !== null && statusOf.get(spec.component) === "stable"
      ? ("stable" as const)
      : ("preview" as const),
}));
for (const name of Object.keys(componentFacts))
  if (!finished.some((spec) => spec.name === name))
    problems.push(`facts.ts: ${name} names no controller of the specification`);

if (problems.length > 0) {
  console.error(problems.map((problem) => `✗ ${problem}`).join("\n"));
  process.exit(1);
}

/* The files, formatted as the repository formats them. */
const header =
  "// Generated by `pnpm spec:update` from Core's controllers and src/spec/samples.ts: do not edit.\n";
const plans = planBlueprints(Object.values(blueprintFiles), finished, coreTypes(core).kinds);
const variants: Record<string, Record<string, (boolean | string)[]>> = {};
for (const plan of plans)
  for (const part of plan.parts) {
    for (const prop of part.props) {
      if (!isConfigurableVariant(part, prop)) continue;
      const values = Object.keys(part.variants[prop.name] ?? {});
      variants[part.name] ??= {};
      variants[part.name][prop.name] =
        typeof prop.default === "boolean" ? values.map((value) => value === "true") : values;
    }
  }
const files = new Map([
  [
    join(core, "src", "spec", "variants.generated.ts"),
    "// Generated by `pnpm spec:update` from Core's blueprint variant plans: do not edit.\nexport const componentVariantValues = " +
      JSON.stringify(variants) +
      " as const;\n",
  ],
  [
    specFile,
    `${header}import type { ComponentSpec } from "./types";\n\n` +
      `export const componentSpecs: readonly ComponentSpec[] = ${JSON.stringify(finished)};\n`,
  ],
  [
    partsFile,
    `${header}\n/** The parts of each Core component, by \`data-wui-component\`: every controller of it together. */\n` +
      `export const componentParts = ${JSON.stringify(
        Object.fromEntries(
          components.map((component) => [component, componentParts.get(component)]),
        ),
      )} as const;\n`,
  ],
  [
    inspectFile,
    // What `inspect` checks, from the blueprints read against this specification.
    `${header.replace("Core's controllers and src/spec/samples.ts", "Core's blueprints (`partChecks`)")}import type { InspectedComponent } from "./inspect";\n\n` +
      "/** Each component's parts that have development checks, and how a page shows them. */\n" +
      `export const inspectedComponents: readonly InspectedComponent[] = ${JSON.stringify(
        inspectTable(plans, finished),
      )};\n`,
  ],
]);

const stale: string[] = [];
// The files in one Biome run (`format-files.ts`).
const formattedFiles = formatFiles(repo, files, { command: "format" });
for (const path of files.keys()) {
  const formatted = formattedFiles.get(path) as string;
  let current: string | undefined;
  try {
    current = readFileSync(path, "utf8").replace(/\r\n/g, "\n");
  } catch {
    current = undefined;
  }
  if (current === formatted) continue;
  if (mode === "write") writeFileSync(path, formatted);
  else stale.push(relative(repo, path).replace(/\\/g, "/"));
}

const parts = finished.reduce((sum, spec) => sum + spec.parts.length, 0);
if (stale.length > 0) {
  console.error(
    `✗ The component specification differs from what Core's controllers say: ${stale.join(", ")}.\n` +
      "  Run `pnpm spec:update` and commit the result.",
  );
  process.exit(1);
}
console.log(
  `Component specification ${mode === "write" ? "written" : "up to date"}: ` +
    `${finished.length} controllers, ${parts} parts, ${components.length} components.`,
);
