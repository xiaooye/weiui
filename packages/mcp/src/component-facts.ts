import {
  getComponentMetadata,
  type PortabilityClass,
  type WeiFramework,
} from "@weiui/core/registry";
import { type ComponentSpec, type SpecKeyboardScenario, specsOfComponent } from "@weiui/core/spec";
import { reactExport } from "./component-export.js";
import { componentNames, IMPORT_SUBPATHS, nearest } from "./component-names.js";
import { runtimeModule } from "./package-name.js";
import { parentOf } from "./part-tree.js";
import type { RegistryComponentSchema } from "./registry-types.js";
import { publicOptions } from "./spec-index.js";

export {
  componentNames,
  distance,
  IMPORT_SUBPATHS,
  nearest,
  partTag,
  pascal,
} from "./component-names.js";

/**
 * What an agent is told about a component, assembled from Core: the registry (status,
 * portability, runtimes) and the specification (parts, roles, state attributes, options). The
 * published record contributes the React props, prose and examples. Used by the MCP tools, the CLI
 * and `apps/docs/scripts/build-llms-txt.ts`, so every surface says the same thing.
 */

export interface PartNode {
  name: string;
  roles: string[];
  /** The attributes that take one of a few values, `data-state=closed|open`. */
  states: string[];
  children: PartNode[];
}

export interface FactOption {
  name: string;
  type: string;
  optional: boolean;
  default?: string;
  description?: string;
}

export interface ComponentFacts {
  name: string;
  /** The `data-wui-component` of its Core controllers; absent for a purely visual component. */
  component?: string;
  status: "stable" | "preview" | "ecosystem";
  portability: PortabilityClass;
  runtimes: WeiFramework[];
  /** Whether Core's specification, not a hand-written list, gave the parts. */
  specified: boolean;
  parts: PartNode[];
  options: FactOption[];
  keyboard?: readonly SpecKeyboardScenario[];
  /** Every part name, nested ones too. */
  partNames: string[];
}

/** The option types as a framework's props take them: a value, not Core's accessor around it. */
export function plainType(type: string): string {
  // A command with no arguments is still a callback, even when it returns nothing.
  if (type === "() => void") return type;
  const live = /^Live<(.+)>$/.exec(type);
  if (live?.[1]) return live[1];
  const either = /^(.+) \| \(\(\) => \1\)$/.exec(type);
  if (either?.[1]) return either[1];
  const accessor = /^\(\) => (.+?)(?: \| undefined)?$/.exec(type);
  return accessor?.[1] ?? type;
}

function states(spec: ComponentSpec["parts"][number]): string[] {
  const out: string[] = [];
  for (const attribute of spec.attributes) {
    if (!attribute.values || attribute.name === "type") continue;
    const values = attribute.values.filter((value) => value !== "");
    out.push(values.length === 0 ? attribute.name : `${attribute.name}=${values.join("|")}`);
  }
  return out;
}

function buildTree(component: string | undefined, specs: readonly ComponentSpec[]): PartNode[] {
  const nodes = new Map<string, PartNode>();
  for (const spec of specs)
    for (const part of spec.parts) {
      if (part.unmarked || nodes.has(part.name)) continue;
      nodes.set(part.name, {
        name: part.name,
        roles: [...part.roles],
        states: states(part),
        children: [],
      });
    }
  const top = nodes.has("root") ? "root" : nodes.keys().next().value;
  const roots: PartNode[] = [];
  for (const node of nodes.values()) {
    const parent = component === undefined ? undefined : parentOf(component, node.name);
    const wanted = parent === null || node.name === top ? undefined : (parent ?? top);
    const holder = wanted === undefined || wanted === node.name ? undefined : nodes.get(wanted);
    (holder ? holder.children : roots).push(node);
  }
  return roots;
}

function flatten(nodes: readonly PartNode[]): string[] {
  return nodes.flatMap((node) => [node.name, ...flatten(node.children)]);
}

function specOptions(entryName: string, specs: readonly ComponentSpec[]): FactOption[] {
  return publicOptions(entryName, specs).map((option) => ({
    name: option.name,
    type: plainType(option.type),
    optional: option.optional,
    ...(option.default === undefined ? {} : { default: option.default }),
    ...(option.description === undefined ? {} : { description: option.description }),
  }));
}

function recordOptions(record: RegistryComponentSchema): FactOption[] {
  return record.props.map((prop) => ({
    name: prop.name,
    type: prop.type,
    optional: prop.required !== true,
    ...(prop.default === undefined ? {} : { default: prop.default }),
    ...(prop.description ? { description: prop.description } : {}),
  }));
}

/**
 * The component's Core facts. With its registry record the options are the props React takes:
 * Core also has options the runtimes fill in themselves. A prop without a default or a description
 * gets those of Core's option of that name.
 */
export function componentFacts(
  name: string,
  record?: RegistryComponentSchema,
): ComponentFacts | undefined {
  const entry = getComponentMetadata(name);
  if (!entry) return undefined;
  const specs = entry.component === undefined ? [] : specsOfComponent(entry.component);
  const specified = specs.length > 0;
  const parts: PartNode[] = specified
    ? buildTree(entry.component, specs)
    : entry.parts.map((part) => ({ name: part, roles: [], states: [], children: [] }));
  const core = specified ? specOptions(entry.name, specs) : [];
  const known = new Map(core.map((option) => [option.name, option]));
  const options = record
    ? recordOptions(record).map((option) => ({ ...known.get(option.name), ...option }))
    : core;
  return {
    name: entry.name,
    ...(entry.component === undefined ? {} : { component: entry.component }),
    status: entry.status,
    portability: entry.portability,
    runtimes: (Object.keys(entry.frameworks) as WeiFramework[]).filter(
      (framework) => entry.frameworks[framework],
    ),
    specified,
    parts,
    options,
    keyboard: specs.flatMap((spec) => spec.facts.keyboard ?? []),
    partNames: flatten(parts),
  };
}

/** The import line for a component, with the compound names the React package exports. */
export function importLine(name: string, compound: readonly string[] = []): string {
  const root = reactExport(name);
  const path = IMPORT_SUBPATHS[root] ?? runtimeModule("react");
  return `import { ${[root, ...compound.filter((item) => item !== root)].join(", ")} } from "${path}";`;
}

function firstSentence(text: string, limit = 110): string {
  const flat = text.replace(/\s+/g, " ").trim();
  const end = flat.search(/[.!?](?:\s|$)/);
  const sentence = end === -1 ? flat : flat.slice(0, end + 1);
  return sentence.length > limit ? `${sentence.slice(0, limit - 1).trimEnd()}…` : sentence;
}

function renderNode(node: PartNode, depth: number): string[] {
  const roles = node.roles.length > 0 ? ` [${node.roles.join("/")}]` : "";
  const state = node.states.length > 0 ? `: ${node.states.join(" ")}` : "";
  return [
    `${"  ".repeat(depth)}- ${node.name}${roles}${state}`,
    ...node.children.flatMap((child) => renderNode(child, depth + 1)),
  ];
}

function renderOption(option: FactOption): string {
  const fallback = option.default === undefined ? "" : ` = ${option.default}`;
  // "See `Type`." says nothing the type does not.
  const about =
    option.description && !option.description.startsWith("See `")
      ? ` — ${firstSentence(option.description)}`
      : "";
  return `- ${option.name}${option.optional ? "?" : ""}: ${option.type}${fallback}${about}`;
}

/**
 * The fixed compact layout of a component's specification facts: one status line, the import
 * line, the parts as a tree with role and state attributes, the options. `llms-full.txt` puts it
 * ahead of each docs page; `get_component` builds on it.
 */
export function renderSpec(facts: ComponentFacts, compound: readonly string[] = []): string {
  const lines = [
    `${facts.status} · class ${facts.portability} · ${facts.runtimes.join(" ")}`,
    importLine(facts.name, compound),
    "parts:",
    ...facts.parts.flatMap((node) => renderNode(node, 0)),
  ];
  if (facts.options.length > 0) lines.push("options:", ...facts.options.map(renderOption));
  if (facts.keyboard?.length)
    lines.push(
      "keyboard:",
      ...facts.keyboard.map(({ part, keys, effect }) => `  ${part} [${keys.join(", ")}] ${effect}`),
    );
  return lines.join("\n");
}

const SITE = "https://ui.wei-dev.com";

/**
 * The answer to "what is this component": purpose, import, parts, options, the docs page's keyboard
 * and accessibility notes, one example, and where to read more.
 */
export function renderComponent(facts: ComponentFacts, record?: RegistryComponentSchema): string {
  const out = [`# ${facts.name}`];
  if (record?.description) out.push(record.description);
  out.push(renderSpec(facts, record?.compound));
  if (record && record.accessibility.length > 0)
    out.push("keyboard and accessibility:", ...record.accessibility.map((note) => `- ${note}`));
  // Drop only bindings already listed by renderSpec. Keep siblings, aliases and other modules.
  const root = reactExport(facts.name);
  const bindings = new Set([root, ...(record?.compound ?? [])]);
  const code = record?.examples[0]?.code.replace(
    /^import\s*\{([^{}]+)\}\s*from\s*["']([^"']+)["'];?[ \t]*(?:\r?\n|$)/gm,
    (line, names: string, path: string) => {
      if (path !== (IMPORT_SUBPATHS[root] ?? runtimeModule("react"))) return line;
      const extra = names
        .split(",")
        .map((name) => name.trim())
        .filter((name) => name && !bindings.has(name));
      return extra.length ? `import { ${extra.join(", ")} } from "${path}";\n` : "";
    },
  );
  if (code) out.push("example:", "```tsx", code.trim(), "```");
  const docs = record?.docs ? ` Docs: ${SITE}${record.docs}.` : "";
  out.push(`more: get_example for other runtimes or variants.${docs}`);
  return out.join("\n");
}

/** The error text for a component name Core does not know: the nearest names and where to look. */
export function unknownComponentMessage(name: string): string {
  const close = nearest(name, componentNames());
  const alias = ALIASES[name];
  const hint = close ?? alias;
  return `Unknown component: ${name}.${hint ? ` Did you mean ${hint}?` : ""} list_components gives every name; search_components finds one by what it does.`;
}

/** Names other libraries use for a component WeiUI spells differently. */
const ALIASES: Readonly<Record<string, string>> = {
  Modal: "Dialog",
  Sheet: "Drawer",
  Dropdown: "Menu",
  DropdownMenu: "Menu",
  Snackbar: "Toast",
  Toggle: "Switch",
  TextField: "Input",
  Popper: "Popover",
  Progress: "ProgressBar",
  Navbar: "AppBar",
};
