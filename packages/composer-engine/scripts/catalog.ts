/*
 * The design catalog's rendering data, derived: which element family and part each GenUI catalog
 * name is in the four runtimes, where each of its props goes, and what a registry component that
 * is not in the catalog is left out for. Nothing here names a component: GenUI's catalog and
 * profiles say what a document may hold, Core's blueprints what each runtime exports, Elements'
 * anatomy what a consumer writes. `--write` regenerates; without it the build fails on drift.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { componentRegistry, getComponentMetadata } from "@weiui/core/registry";
import { blueprints } from "../../core/src/blueprint/index";
import { anatomies } from "../../elements/scripts/anatomy.generated";
import {
  type Anatomy,
  type InnerNode,
  NATIVE,
  type PartAnatomy,
} from "../../elements/scripts/markup";
import { catalogData } from "../../genui/src/catalog/catalog.generated";
import { componentProfiles, notExposed } from "../../genui/src/catalog/profiles";

type Scalar = string | number | boolean;
/** Where a prop goes when it is not written under its own name on the node's own element. */
type Target =
  | { readonly as: string } // another name: the state's `defaultValue`, `aria-label`
  | { readonly slot: string } // a named slot's text
  | { readonly on: string; readonly as?: string }; // a part the node writes around its children
interface Render {
  family: string;
  /** The part's `data-part`; absent for the family's root. */
  marker?: string;
  /** What React, Vue and Svelte export it as. */
  export: string;
  to?: Record<string, Target>;
  /** The prop of the owner this part is one item of, and the item's keys a document names otherwise. */
  list?: { prop: string; rename?: Record<string, string> };
  defaults?: Record<string, Scalar>;
}

const exported = new Map<string, { family: string; marker?: string }>();
for (const blueprint of blueprints) {
  const anatomy = anatomies[blueprint.name];
  if (!anatomy) continue;
  exported.set(Object.keys(blueprint.parts)[0] as string, { family: blueprint.name });
  for (const [marker, part] of Object.entries(anatomy.parts))
    exported.set(part.name, { family: blueprint.name, marker });
}
const slotsOf = (nodes: readonly InnerNode[] = []): string[] =>
  nodes.flatMap((node) => ("slot" in node ? [node.slot] : slotsOf(node.children)));
const forwardOf = (nodes: readonly InnerNode[] = []): string | undefined => {
  for (const node of nodes) {
    if ("slot" in node) continue;
    if (node.forward && !node.optional) return node.tag;
    const inside = forwardOf(node.children);
    if (inside) return inside;
  }
  return undefined;
};
const capital = (text: string) => `${text[0]?.toUpperCase()}${text.slice(1)}`;

/** Whether the part or root takes `key` under its own name in every runtime. */
function takes(anatomy: Anatomy, part: PartAnatomy | undefined, key: string): boolean {
  if (part)
    return (
      part.props[key] !== undefined ||
      part.text?.includes(key) === true ||
      part.when?.[key] !== undefined ||
      (NATIVE[forwardOf(part.inner) ?? part.tag] ?? []).includes(key)
    );
  const control = forwardOf(anatomy.own ? [anatomy.own] : anatomy.inner);
  return (
    key in anatomy.attributes ||
    anatomy.properties.includes(key) ||
    (NATIVE[control ?? ""] ?? []).includes(key)
  );
}

const render: Record<string, Render> = {};
const used = new Set<string>();
for (const entry of catalogData.components) {
  if (entry.status !== "stable") continue;
  const fail = (why: string): never => {
    throw new Error(`Composer: review ${entry.name}: ${why}`);
  };
  const metadata = getComponentMetadata(entry.component);
  if (!metadata || Object.values(metadata.frameworks).some((supported) => !supported))
    fail("not in all four runtimes");
  const profile = componentProfiles[entry.component];
  const decision = entry.part ? profile?.parts?.[entry.part] : profile;
  const named = decision?.react ?? `${entry.component}${entry.part ? capital(entry.part) : ""}`;
  const names = typeof named === "string" ? [named] : [...named];
  const first = names[0] as string;
  if (first.includes(":")) {
    // An item of a list its owner takes as data: it renders nothing of its own.
    const [owner, prop] = first.split(":") as [string, string];
    const at = exported.get(owner) ?? fail(`no runtime exports ${owner}`);
    const anatomy = anatomies[at.family] as Anatomy;
    if (!anatomy.properties.includes(prop)) fail(`${owner} takes no ${prop}`);
    const rename = Object.fromEntries(
      Object.entries(decision?.rename ?? {}).map(([to, from]) => [from, to]),
    );
    render[entry.name] = {
      family: at.family,
      export: owner,
      list: { prop, ...(Object.keys(rename).length ? { rename } : {}) },
    };
    continue;
  }
  const at = exported.get(first) ?? fail(`no runtime exports ${first}`);
  const anatomy = anatomies[at.family] as Anatomy;
  used.add(at.family);
  const blueprint = blueprints.find((candidate) => candidate.name === at.family);
  const own = at.marker ? anatomy.parts[at.marker] : anatomy.visual;
  const slots = slotsOf(own ? own.inner : anatomy.own ? [anatomy.own] : anatomy.inner);
  const to: Record<string, Target> = {};
  const defaults: Record<string, Scalar> = {};
  for (const key of Object.keys(entry.props)) {
    if (key === entry.state) {
      const initial = `default${capital(key)}`;
      if (at.marker || !(initial in anatomy.attributes)) fail(`${key} has no ${initial}`);
      to[key] = { as: initial };
      continue;
    }
    // A prop of a part the node writes around its children (a select's trigger and value).
    const around = names.slice(1).find((name) => {
      const other = exported.get(name);
      return other?.marker && takes(anatomy, anatomy.parts[other.marker], key);
    });
    if (takes(anatomy, own, key)) {
      const spec = blueprint?.parts[first];
      const value =
        spec?.props?.[key]?.default ?? spec?.defaultVariants?.[key] ?? own?.defaults?.[key];
      if (["string", "number", "boolean"].includes(typeof value)) defaults[key] = value as Scalar;
    } else if (around) to[key] = { on: exported.get(around)?.marker as string };
    else if (slots.includes(key)) to[key] = { slot: key };
    else if (key === "label")
      to[key] = names.length > 1 ? { on: "trigger", as: "aria-label" } : { as: "aria-label" };
    else fail(`${key} has no place in ${at.family}${at.marker ? `'s ${at.marker}` : ""}`);
  }
  for (const slot of Object.keys(entry.slots)) if (!slots.includes(slot)) fail(`no slot ${slot}`);
  render[entry.name] = {
    family: at.family,
    ...(at.marker ? { marker: at.marker } : {}),
    export: first,
    ...(Object.keys(to).length ? { to } : {}),
    ...(Object.keys(defaults).length ? { defaults } : {}),
  };
}
// The parts a shape writes around a node's children are exported too (a stepper's separator).
const families = Object.fromEntries([...used].sort().map((name) => [name, anatomies[name]]));
const excluded = Object.fromEntries(
  componentRegistry
    .map((item) => item.name)
    .filter((name) => !catalogData.components.some((entry) => entry.component === name))
    .sort()
    .map((name) => [name, notExposed[name] ?? "GenUI's catalog does not map it"]),
);

const source = readFileSync(new URL("../../elements/scripts/markup.ts", import.meta.url), "utf8");
const files = {
  "catalog.generated.ts": `// Generated by catalog:update from GenUI's catalog, Core's blueprints and Elements' anatomy.\nexport const render = ${JSON.stringify(render, null, 2)} as const;\nexport const excluded = ${JSON.stringify(excluded, null, 2)} as const;\n`,
  "anatomy.generated.ts": `// Generated by catalog:update from packages/elements/scripts/anatomy.generated.ts: the families the design catalog renders.\nimport type { Anatomy } from "./markup.generated.js";\n\nexport const anatomies: Readonly<Record<string, Anatomy>> = ${JSON.stringify(families, null, 2)};\n`,
  "markup.generated.ts": `// Generated by catalog:update: packages/elements/scripts/markup.ts as it is. Change that file, not this one.\n${source}`,
};
const write = process.argv.includes("--write");
for (const [name, text] of Object.entries(files)) {
  const file = new URL(`../src/${name}`, import.meta.url);
  if (write) writeFileSync(file, text);
  else if (name === "markup.generated.ts") {
    if (readFileSync(file, "utf8").replace(/\r\n/g, "\n") !== text.replace(/\r\n/g, "\n"))
      throw new Error("Composer markup drift: run catalog:update");
  }
}
if (!write) {
  const current = await import("../src/catalog.generated");
  const shapes = await import("../src/anatomy.generated");
  if (
    JSON.stringify(current.render) !== JSON.stringify(render) ||
    JSON.stringify(current.excluded) !== JSON.stringify(excluded) ||
    JSON.stringify(shapes.anatomies) !== JSON.stringify(families)
  )
    throw new Error(
      "Composer catalog drift: run pnpm --filter @weiui/composer-engine catalog:update and review the changes",
    );
}
