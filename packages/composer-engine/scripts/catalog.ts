/*
 * The design catalog's rendering data, derived: which element family and part each GenUI catalog
 * name is in the four runtimes, where each of its props goes, and what a registry component that
 * is not in the catalog is left out for. Nothing here names a component: GenUI's catalog (the
 * default one and the opt-in components of `@weiui/genui/extended`) and profiles say what a
 * document may hold, Core's blueprints what each runtime exports, Elements' anatomy what a
 * consumer writes. `--write` regenerates; without it the build fails on drift.
 */
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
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
import { extendedCatalogData } from "../../genui/src/catalog/catalog-extended.generated";
import { componentProfiles, notExposed } from "../../genui/src/catalog/profiles";

type Scalar = string | number | boolean;
/** Where a prop goes when it is not written under its own name on the node's own element. */
type Target =
  | { readonly as: string } // another name: the state's `defaultValue`, `aria-label`
  | { readonly slot: string } // a named slot's text
  | { readonly on: string; readonly as?: string } // a part the node writes around its children
  | { readonly in: string } // a key of the one object property the element takes (a card's `source`)
  | { readonly read: true }; // read by the node's shape in plan.ts, as GenUI's adapter reads it
type Runtime = "react" | "vue" | "svelte" | "elements";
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
  /**
   * A part that holds exactly one node whose element cannot sit inside the part's own (a button
   * in a button): the child takes the part's element. `asChild`: the part offers it, its element
   * otherwise its own; `child`: the part has no element but the consumer's one child.
   */
  merge?: "asChild" | "child";
  /** A part that draws nothing of its own: its node names an action (a confirmation's approve). */
  silent?: true;
  /** The runtimes that have it, where not all four do (the registry's). */
  runtimes?: Runtime[];
  /**
   * GenUI's React renderer draws it inside a box-less element of its own (`Contents`, in
   * packages/genui/src/react/adapters.tsx), which is the node's box once it has a layout: an
   * export puts the node's layout style on an element around it too.
   */
  wrapper?: true;
}

/**
 * Where each runtime exports a family, when not from its root entry (`@weiui/react/ai`): read from
 * the entry points' exported names in scripts/baselines/api, which `check:api` keeps true.
 */
const entries = Object.fromEntries(
  (["react", "vue", "svelte"] as const).map((runtime) => {
    const folder = new URL(`../../../scripts/baselines/api/${runtime}/`, import.meta.url);
    const files = readdirSync(folder)
      .filter((file) => file.endsWith(".txt") && !file.includes("headless"))
      .sort((a, b) => Number(b === "index.txt") - Number(a === "index.txt"));
    return [
      runtime,
      files.map((file) => ({
        path: file === "index.txt" ? "" : file.slice(0, -4).replaceAll("__", "/"),
        names: new Set(
          readFileSync(new URL(file, folder), "utf8")
            .split(/\r?\n/)
            .filter((line) => line.endsWith("\tvalue"))
            .map((line) => line.split("\t")[0]),
        ),
      })),
    ];
  }),
);
const modules: Record<string, Partial<Record<Runtime, string>>> = {};
const located = new Map<string, string>();
/** Slots that fill a part of the same name, which the element writes when the slot is given. */
const partSlots = new Set<string>();
/** Records the entry `runtime` exports a family's `name` from: one entry for all of a family. */
function locate(family: string, runtime: "react" | "vue" | "svelte", name: string) {
  const at = entries[runtime]?.find((entry) => entry.names.has(name));
  if (!at) throw new Error(`${family}: @weiui/${runtime} exports no ${name}`);
  const known = located.get(`${family} ${runtime}`);
  if (known !== undefined && known !== at.path)
    throw new Error(`${family}: @weiui/${runtime} splits it across entries`);
  located.set(`${family} ${runtime}`, at.path);
  if (at.path) modules[family] = { ...modules[family], [runtime]: at.path };
}
/** Native attributes markup.ts's NATIVE lacks (a form's `name`): reported, until it lists them. */
const NATIVE_MORE: Readonly<Record<string, readonly string[]>> = { form: ["name"] };
const native = (tag: string) => [...(NATIVE[tag] ?? []), ...(NATIVE_MORE[tag] ?? [])];

const exported = new Map<string, { family: string; marker?: string }>();
for (const [family, anatomy] of Object.entries(anatomies)) {
  // A family with no blueprint (a portal) is exported under its own name.
  const blueprint = blueprints.find((candidate) => candidate.name === family);
  exported.set(blueprint ? (Object.keys(blueprint.parts)[0] as string) : anatomy.name, { family });
  for (const [marker, part] of Object.entries(anatomy.parts))
    exported.set(part.name, { family, marker });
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
/** The tag of a family's own element: what a consumer's node of it is in the page. */
const ownTag = (anatomy: Anatomy | undefined) =>
  anatomy?.own?.tag ?? anatomy?.visual?.tag ?? undefined;

/** Whether the part or root takes `key` under its own name in every runtime. */
function takes(anatomy: Anatomy, part: PartAnatomy | undefined, key: string): boolean {
  if (part)
    return (
      part.props[key] !== undefined ||
      part.text?.includes(key) === true ||
      part.when?.[key] !== undefined ||
      native(forwardOf(part.inner) ?? part.tag).includes(key)
    );
  const control = forwardOf(anatomy.own ? [anatomy.own] : anatomy.inner);
  return (
    key in anatomy.attributes ||
    anatomy.properties.includes(key) ||
    native(control ?? "").includes(key)
  );
}

const render: Record<string, Render> = {};
const used = new Set<string>();
const problems: string[] = [];
const data = [...catalogData.components, ...extendedCatalogData.components];
for (const entry of data) {
  const fail = (why: string): never => {
    throw new Error(`${entry.name}: ${why}`);
  };
  try {
    const metadata = getComponentMetadata(entry.component) ?? fail("not in the registry");
    const runtimes = (Object.keys(metadata.frameworks) as Runtime[]).filter(
      (runtime) => metadata.frameworks[runtime],
    );
    const some = runtimes.length < 4 ? { runtimes } : {};
    const profile = componentProfiles[entry.component];
    const decision = entry.part ? profile?.parts?.[entry.part] : profile;
    const named = decision?.react ?? `${entry.component}${entry.part ? capital(entry.part) : ""}`;
    const names = typeof named === "string" ? [named] : [...named];
    if (entry.reactOnly) {
      // An integration only React draws: no anatomy, its props are its React export's own (GenUI
      // derives them from it), and a prop only its adapter reads goes to the shape in plan.ts.
      if (runtimes.join() !== "react") fail("React only in GenUI, not in the registry");
      const first = names[0] ?? fail("no React export");
      locate(entry.component, "react", first);
      const to: Record<string, Target> = {};
      for (const key of Object.keys(profile?.adapterProps ?? {})) to[key] = { read: true };
      render[entry.name] = {
        family: entry.component,
        export: first,
        ...(Object.keys(to).length ? { to } : {}),
        ...some,
      };
      continue;
    }
    if (runtimes.length < 4) fail(`not in all four runtimes (${runtimes.join(", ")})`);
    // A part that draws nothing in any runtime: its owner's adapter only collects its node.
    if (names.length === 0) {
      const owner = render[entry.component] ?? fail(`${entry.component} is not placed`);
      render[entry.name] = { family: owner.family, export: owner.export, silent: true };
      continue;
    }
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
    for (const runtime of ["react", "vue", "svelte"] as const) locate(at.family, runtime, first);
    const blueprint = blueprints.find((candidate) => candidate.name === at.family);
    const own = at.marker ? anatomy.parts[at.marker] : anatomy.visual;
    const slots = slotsOf(own ? own.inner : anatomy.own ? [anatomy.own] : anatomy.inner);
    // A slot named for a part that holds just that slot: the element writes the part itself when
    // the slot is given (a tool call's approval, a confirmation's details).
    const filled = (key: string) => {
      const part = at.marker ? undefined : anatomy.parts[key];
      const only = part?.inner?.length === 1 ? part.inner[0] : undefined;
      const fills = only !== undefined && "slot" in only && only.slot === "default";
      if (fills) partSlots.add(key);
      return fills;
    };
    // A node whose fields are one object property's keys: those of the list item named after it
    // (a source card's fields are a citation source's), the property the one the element takes
    // that the catalog does not.
    const item = names
      .slice(1)
      .find((name) => name.includes(":"))
      ?.split(":");
    const itemKeys = item
      ? Object.keys(
          data.find(
            (other) =>
              other.component === item[0] &&
              other.part &&
              componentProfiles[item[0] as string]?.parts?.[other.part]?.react === item.join(":"),
          )?.props ?? fail(`no list item ${item.join(":")}`),
        )
      : [];
    const holders = anatomy.properties.filter((property) => !(property in entry.props));
    const to: Record<string, Target> = {};
    const defaults: Record<string, Scalar> = {};
    for (const key of Object.keys(entry.props)) {
      if (key === entry.state) {
        const initial = `default${capital(key)}`;
        if (at.marker) fail(`${key} is the state of a part`);
        if (initial in anatomy.attributes) to[key] = { as: initial };
        // A family with no uncontrolled default holds the state under its own name: a design's
        // value is where it starts (a command palette's `open`).
        else if (!takes(anatomy, undefined, key))
          fail(`${key} has no ${initial}, and ${at.family} takes no ${key}`);
        continue;
      }
      if (itemKeys.includes(key)) {
        if (holders.length !== 1) fail(`${key}: no one object property holds ${item?.join(":")}`);
        to[key] = { in: holders[0] as string };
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
      else if (slots.includes(key) || filled(key)) to[key] = { slot: key };
      else if (key === "label")
        to[key] = names.length > 1 ? { on: "trigger", as: "aria-label" } : { as: "aria-label" };
      else fail(`${key} has no place in ${at.family}${at.marker ? `'s ${at.marker}` : ""}`);
    }
    for (const slot of Object.keys(entry.slots))
      if (!slots.includes(slot) && !filled(slot)) fail(`no slot ${slot}`);
    // A part that holds one node of its own element's kind (an overlay's trigger, a button that
    // holds a Button): an element cannot sit in its own kind, so the child takes the part's.
    let merge: Render["merge"];
    if (entry.children === "node" && at.marker && own) {
      const tags = entry.accepts.map((name) => {
        const holder = exported.get(name);
        return name.includes(".") || !holder ? undefined : ownTag(anatomies[holder.family]);
      });
      if (own.tag === "") merge = "child";
      else if (tags.length && tags.every((tag) => tag === own.tag)) {
        const only = own.inner?.length === 1 ? own.inner[0] : undefined;
        const offered =
          blueprint?.parts[first]?.asChild === true ||
          (only !== undefined && "slot" in only && only.slot === "default");
        if (!offered)
          fail(`holds one <${own.tag}> in its own <${own.tag}> and offers no asChild for it`);
        merge = "asChild";
      }
    }
    render[entry.name] = {
      family: at.family,
      ...(at.marker ? { marker: at.marker } : {}),
      export: first,
      ...(Object.keys(to).length ? { to } : {}),
      ...(Object.keys(defaults).length ? { defaults } : {}),
      ...(merge ? { merge } : {}),
    };
  } catch (error) {
    problems.push((error as Error).message);
  }
}
// Every name the derivation cannot place, at once: each is a decision to make in the data.
if (problems.length) throw new Error(`Composer: review\n  ${problems.join("\n  ")}`);

/**
 * The catalog names GenUI's React adapters draw inside `<Contents>`, read off their source: an
 * adapter entry (`  Name: {` or `  "Name.part": factory(…)`) whose body writes `<Contents`, or that
 * a top-level factory which writes it makes. Every adapter file is read, GenUI.tsx (the renderer,
 * no adapter) aside; a name GenUI's catalog does not have is a reading gone wrong.
 */
function drawnInContents(): Set<string> {
  const folder = new URL("../../genui/src/react/", import.meta.url);
  const direct = new Set<string>();
  const factories = new Set<string>();
  const calls: [entry: string, factory: string][] = [];
  for (const file of readdirSync(folder).filter((name) => /\.tsx?$/.test(name))) {
    if (file === "GenUI.tsx") continue;
    let top: string | undefined;
    let entry: string | undefined;
    for (const line of readFileSync(new URL(file, folder), "utf8").split(/\r?\n/)) {
      const declared = /^(?:export )?(?:function|const|let) (\w+)/.exec(line);
      if (declared) {
        top = declared[1];
        entry = undefined;
      }
      const keyed = /^ {2}(?:"([A-Z]\w*(?:\.\w+)?)"|([A-Z]\w*)): (.*)$/.exec(line);
      if (keyed) {
        entry = keyed[1] ?? keyed[2];
        const made = /^(\w+)(?:\(|,$)/.exec(keyed[3] ?? "");
        if (entry && made?.[1]) calls.push([entry, made[1]]);
      }
      if (!/<Contents\b/.test(line)) continue;
      if (entry) direct.add(entry);
      else if (top) factories.add(top);
    }
  }
  for (const [entry, factory] of calls) if (factories.has(factory)) direct.add(entry);
  const stray = [...direct].filter((name) => !data.some((entry) => entry.name === name));
  if (stray.length) throw new Error(`Composer: GenUI draws ${stray.join(", ")} in Contents`);
  return direct;
}
for (const name of drawnInContents()) {
  const made = render[name];
  if (made) made.wrapper = true;
}
// The parts a shape writes around a node's children are exported too (a stepper's separator).
const families = Object.fromEntries([...used].sort().map((name) => [name, anatomies[name]]));
/** Why a design cannot hold a registry component: GenUI does not map it, for the reason it gives. */
function leftOut(name: string): string {
  const metadata = getComponentMetadata(name);
  const why =
    notExposed[name] ?? "it is in neither its catalog nor its list of unmapped components";
  return `registry status ${metadata?.status}: GenUI does not map it: ${why}`;
}
const excluded = Object.fromEntries(
  componentRegistry
    .map((item) => item.name)
    .filter((name) => !Object.keys(render).some((key) => key.split(".")[0] === name))
    .sort()
    .map((name) => [name, leftOut(name)]),
);

const source = readFileSync(new URL("../../elements/scripts/markup.ts", import.meta.url), "utf8");
const files = {
  "catalog.generated.ts": `// Generated by catalog:update from GenUI's catalog, Core's blueprints and Elements' anatomy.\nexport const render = ${JSON.stringify(render, null, 2)} as const;\nexport const excluded = ${JSON.stringify(excluded, null, 2)} as const;\n/** Where React, Vue and Svelte export a family, when not from their root entry. */\nexport const modules = ${JSON.stringify(modules, null, 2)} as const;\n/** Slots that fill a part of their own name, which the element writes when given one. */\nexport const partSlots = ${JSON.stringify([...partSlots].sort())} as const;\n`,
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
    JSON.stringify(current.modules) !== JSON.stringify(modules) ||
    JSON.stringify(current.partSlots) !== JSON.stringify([...partSlots].sort()) ||
    JSON.stringify(shapes.anatomies) !== JSON.stringify(families)
  )
    throw new Error(
      "Composer catalog drift: run pnpm --filter @weiui/composer-engine catalog:update and review the changes",
    );
}
