import {
  componentRegistry,
  getComponentMetadata,
  type PortabilityClass,
  type WeiFramework,
} from "@weiui/core/registry";
import { type ComponentSpec, type SpecKeyboardScenario, specsOfComponent } from "@weiui/core/spec";
import { reactExport } from "./component-export.js";
import { packageName, runtimeModule } from "./package-name.js";
import { parentOf } from "./part-tree.js";
import type { RegistryComponentSchema } from "./registry-types.js";
import { publicOptions } from "./spec-index.js";

/**
 * What an agent is told about a component, assembled from Core: the registry (status,
 * portability, runtimes) and the specification (parts, roles, state attributes, options). The
 * docs page contributes only prose and the example. Used by the MCP tools, the CLI and
 * `apps/docs/scripts/build-llms-txt.ts`, so every surface says the same thing.
 */

/** The only facts Core cannot give: heavy components and the AI components are imported from a subpath, not the barrel. */
export const IMPORT_SUBPATHS: Readonly<Record<string, string>> = {
  Editor: runtimeModule("react", "editor"),
  DataTable: runtimeModule("react", "data-table"),
  BarChart: runtimeModule("react", "chart"),
  LineChart: runtimeModule("react", "chart"),
  AreaChart: runtimeModule("react", "chart"),
  PieChart: runtimeModule("react", "chart"),
  DonutChart: runtimeModule("react", "chart"),
  RadarChart: runtimeModule("react", "chart"),
  // The AI interface components are not in the main barrel: the `react/ai` subpath holds them.
  MessageList: runtimeModule("react", "ai"),
  Message: runtimeModule("react", "ai"),
  StreamingText: runtimeModule("react", "ai"),
  CodeBlock: runtimeModule("react", "ai"),
  PromptInput: runtimeModule("react", "ai"),
  PromptAttachments: runtimeModule("react", "ai"),
  PromptTrigger: runtimeModule("react", "ai"),
  PromptSuggestions: runtimeModule("react", "ai"),
  ToolCall: runtimeModule("react", "ai"),
  Reasoning: runtimeModule("react", "ai"),
  Citations: runtimeModule("react", "ai"),
  Confirmation: runtimeModule("react", "ai"),
  TaskList: runtimeModule("react", "ai"),
  UsageMeter: runtimeModule("react", "ai"),
  MessageFeedback: runtimeModule("react", "ai"),
  SourceCard: runtimeModule("react", "ai"),
  ResponseError: runtimeModule("react", "ai"),
  WorkingStatus: runtimeModule("react", "ai"),
};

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

/** `previousTrigger` and `progress-bar` as a component name takes them: `PreviousTrigger`. */
export function pascal(part: string): string {
  return part
    .split("-")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join("");
}

/** The JSX name a part of `component` has: `DialogTitle`; the root part is the component itself. */
export function partTag(component: string, part: string): string {
  return part === "root" ? component : `${component}${pascal(part)}`;
}

/** The option types as a framework's props take them: a value, not Core's accessor around it. */
export function plainType(type: string): string {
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

function recordOptions(record: RegistryComponentSchema | undefined): FactOption[] {
  return (record?.props ?? []).map((prop) => ({
    name: prop.name,
    type: prop.type,
    optional: prop.required !== true,
    ...(prop.default === undefined ? {} : { default: prop.default }),
    ...(prop.description ? { description: prop.description } : {}),
  }));
}

/**
 * The facts of a component, by name (any case). `record` is its registry JSON, read for the React
 * props of a component Core's specification has no options for, and for the props the
 * specification's options leave out.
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
  const options = specified ? specOptions(entry.name, specs) : [];
  const known = new Set(options.map((option) => option.name));
  for (const option of recordOptions(record)) if (!known.has(option.name)) options.push(option);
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

/** Every component name Core's registry knows. */
export function componentNames(): string[] {
  return componentRegistry.map((entry) => entry.name);
}

/** Edit distance where swapping two neighbouring letters counts once. */
export function distance(a: string, b: string): number {
  const rows: number[][] = [];
  for (let row = 0; row <= a.length; row++) {
    rows[row] = [row];
    for (let column = 1; column <= b.length; column++) {
      if (row === 0) {
        (rows[0] as number[])[column] = column;
        continue;
      }
      const cost = a[row - 1] === b[column - 1] ? 0 : 1;
      let best = Math.min(
        (rows[row - 1]?.[column] ?? 0) + 1,
        (rows[row]?.[column - 1] ?? 0) + 1,
        (rows[row - 1]?.[column - 1] ?? 0) + cost,
      );
      if (row > 1 && column > 1 && a[row - 1] === b[column - 2] && a[row - 2] === b[column - 1])
        best = Math.min(best, (rows[row - 2]?.[column - 2] ?? 0) + 1);
      (rows[row] as number[])[column] = best;
    }
  }
  return rows[a.length]?.[b.length] ?? 0;
}

/**
 * The candidate closest to `wanted`, if one is close enough to be a slip of the pen: the same
 * word in another case, or a few letters off for its length.
 */
export function nearest(wanted: string, candidates: Iterable<string>): string | undefined {
  const lower = wanted.toLowerCase();
  let best: string | undefined;
  let bestDistance = Number.POSITIVE_INFINITY;
  const allowed = wanted.length >= 12 ? 3 : wanted.length >= 8 ? 2 : wanted.length >= 5 ? 1 : 0;
  for (const candidate of candidates) {
    if (candidate === wanted) continue;
    const found = candidate.toLowerCase() === lower ? 0 : distance(lower, candidate.toLowerCase());
    if (found <= allowed && found < bestDistance) {
      best = candidate;
      bestDistance = found;
    }
  }
  return best;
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

/** An import from WeiUI's React runtime, under the internal or the published name. */
const REACT_IMPORT = new RegExp(
  `^import\\s[^;]*?from\\s*["'](?:@weiui|${packageName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})\\/react[^"']*["'];?\\n+`,
  "gm",
);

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
  const example = record?.examples[0];
  // The import line above already says what the example imports from the package.
  const code = example?.code.replace(REACT_IMPORT, "");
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
