import { fileURLToPath } from "node:url";
import { componentSpecs } from "@weiui/core/spec";
import { blueprints, type PartPlan, planBlueprints } from "../../../packages/core/src/blueprint";
import { coreTypes } from "../../../packages/core/src/blueprint/core-types";
import { anatomies } from "../../../packages/elements/scripts/anatomy.generated";
import type { Anatomy } from "../../../packages/elements/scripts/markup";
import type {
  ApiComponent,
  ApiRuntime,
  BoundField,
  BoundPart,
  RuntimeBindings,
} from "../src/lib/api-reference-types";

const upper = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const dash = (s: string) => s.replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase();
const modelName = (s: string) => (s === "value" ? "modelValue" : s);
const content = { react: "ReactNode", vue: "VNodeChild", svelte: "string", elements: "string" };

// Svelte exposes a child snippet for both asChild and dynamically tagged elements.
function dynamicTag(nodes: PartPlan["render"]): boolean {
  return nodes.some((node) => {
    if (typeof node === "string") return false;
    if (node.$ === "el") return typeof node.tag !== "string" || dynamicTag(node.children ?? []);
    if (node.$ === "when") return dynamicTag(node.show) || dynamicTag(node.otherwise ?? []);
    if (node.$ === "each") return dynamicTag(node.children);
    return node.$ === "slot" && dynamicTag(node.fallback ?? []);
  });
}

function binding(part: PartPlan, runtime: ApiRuntime, anatomy: Anatomy): BoundPart {
  const elements = runtime === "elements",
    vue = runtime === "vue";
  const marker = Object.entries(anatomy.parts).find(([, p]) => p.name === part.name);
  const native = part.root ? anatomy.attributes : marker?.[1].props;
  const events: string[] = [];
  const slots = part.uses.slots.map(({ name, scope }) => {
    const key =
      vue || elements
        ? name
        : name === "default"
          ? "children"
          : name.replace(/-(\w)/g, (_, l: string) => l.toUpperCase());
    return { name: key, scope: elements ? [] : Object.keys(scope) };
  });
  const fields: BoundField[] = [];
  if (part.asChild && (vue || runtime === "react"))
    fields.push({
      name: "asChild",
      source: "asChild",
      type: "boolean",
      required: false,
      default: "false",
    });
  if (runtime === "svelte" && (part.asChild || dynamicTag(part.render)))
    slots.push({ name: "child", scope: ["props"] });
  for (const prop of part.props) {
    if (elements && part.asks?.[prop.name]) {
      events.push(dash(prop.name.slice(2)));
      continue;
    }
    const initial = part.models.find((m) => prop.name === `default${upper(m.name)}`);
    if (elements && initial) continue; // The same attribute supplies the model's initial value.
    const attr = native?.[prop.name];
    const name =
      vue && prop.model
        ? modelName(prop.model)
        : elements
          ? (attr ?? prop.hostName ?? prop.name)
          : prop.name;
    const sharedSlot = slots.some((s) => s.name === name);
    const type = (runtime === "react" && prop.generic ? prop.generic.ts : prop.type.ts).replace(
      /\bContent\b/g,
      content[runtime],
    );
    const value =
      prop.default ??
      (!prop.model && !prop.required && !prop.optional && type === "boolean" ? false : undefined);
    const model = prop.model;
    const bind = model
      ? vue
        ? model === "value"
          ? "v-model"
          : `v-model:${model}`
        : runtime === "svelte"
          ? `bind:${model}`
          : elements
            ? model
            : (part.models.find((m) => m.name === model)?.change ?? `on${upper(model)}Change`)
      : undefined;
    fields.push({
      name,
      type:
        sharedSlot && type === "string" && (runtime === "react" || runtime === "svelte")
          ? type + (runtime === "react" ? " | ReactNode" : " | Snippet")
          : type,
      source: prop.name,
      required: prop.required,
      ...(value !== undefined ? { default: JSON.stringify(value) } : {}),
      ...(bind ? { binding: bind } : {}),
      ...(elements && part.root && attr && attr !== (prop.hostName ?? prop.name)
        ? { property: prop.hostName ?? prop.name }
        : {}),
      ...(elements
        ? { kind: attr || name === "id" ? ("attribute" as const) : ("property" as const) }
        : {}),
    });
  }
  for (const model of part.models)
    events.push(
      vue
        ? `update:${modelName(model.name)}`
        : elements
          ? `${dash(model.name)}-change`
          : (model.change ?? `on${upper(model.name)}Change`),
    );
  for (const event of part.events) events.push(vue || elements ? event : `on${upper(event)}`);
  if (elements && !part.root && !marker) throw new Error(`Missing native marker for ${part.name}`);
  const tag = part.root ? anatomy.tag : `[data-part="${marker?.[0]}"]`;
  return { name: elements ? tag : part.name, source: part.name, fields, events, slots };
}

/** The four handwritten families are outside the generator. Integrations are React-only.
 * Portal takes a container in all four, with a selector attribute on the custom element. */
function manual(component: ApiComponent, runtime: ApiRuntime): BoundPart[] {
  const portal = component.name === "Portal",
    elements = runtime === "elements";
  const members = component.members.length ? component.members : [component];
  return members.map(({ name, props }) => {
    const fields: BoundField[] = [],
      events: string[] = [];
    for (const prop of props) {
      if (portal && prop.name === "children") continue;
      if (/^on[A-Z]/.test(prop.name)) events.push(prop.name);
      fields.push({
        name: prop.name,
        source: prop.name,
        type: prop.type,
        required: !prop.optional,
        ...(prop.default !== undefined && !(elements && prop.name === "container")
          ? { default: prop.default }
          : {}),
        ...(elements
          ? { kind: prop.name === "disabled" ? ("attribute" as const) : ("property" as const) }
          : {}),
      });
    }
    if (elements)
      fields.push({
        name: "to",
        source: "to",
        type: "string",
        kind: "attribute",
        required: false,
        default: '"body"',
      });
    return {
      name: elements ? "wui-portal" : name,
      source: name,
      fields,
      events,
      slots: portal
        ? [
            {
              name: runtime === "react" || runtime === "svelte" ? "children" : "default",
              scope: [],
            },
          ]
        : [],
    };
  });
}

export function runtimeBindings(
  components: Record<string, ApiComponent>,
  isExported: (component: string, runtime: ApiRuntime, part: string) => boolean,
  reactProps: (part: string) => Set<string> | null,
): RuntimeBindings {
  const root = fileURLToPath(new URL("../../../packages/core/", import.meta.url));
  const plans = planBlueprints(blueprints, componentSpecs, coreTypes(root).kinds);
  const out: RuntimeBindings = {};
  for (const component of Object.values(components)) {
    if (!component.registered) continue;
    const plan = plans.find((p) =>
      p.parts.some((part) => part.root && part.name === component.name),
    );
    const anatomy = plan && anatomies[plan.name];
    if (plan && !anatomy) throw new Error(`Missing Elements anatomy for ${plan.name}`);
    if (!plan && !["Portal", "Chart", "DataTable", "Editor"].includes(component.name))
      throw new Error(`Missing plan for ${component.name}`);
    const byRuntime: Partial<Record<ApiRuntime, BoundPart[]>> = {};
    for (const runtime of component.runtimes)
      byRuntime[runtime] =
        plan && anatomy
          ? plan.parts
              .filter(
                (part) => runtime === "elements" || isExported(component.name, runtime, part.name),
              )
              .map((part) => {
                const result = binding(part, runtime, anatomy);
                if (runtime === "elements" && part.root)
                  for (const option of plan.options)
                    if (option.event) result.events.push(option.event);
                // SearchInput delegates to Input. The Svelte wrapper's public type
                // only adds clearable to div attributes. Elements uses overridable defaults.
                if (part.name === "SearchInput") {
                  const clearable = result.fields.find((f) => f.name === "clearable");
                  if (!clearable) throw new Error("Missing SearchInput.clearable");
                  clearable.default = "true";
                  if (runtime !== "svelte") {
                    const base = plans.find((p) => p.name === "Input")?.parts.find((p) => p.root);
                    if (!base) throw new Error("Missing Input for SearchInput");
                    const input = binding(base, runtime, anatomy);
                    for (const field of input.fields) {
                      if (field.name === "clearable") continue;
                      if (field.name === "type") {
                        if (runtime !== "elements") continue;
                        field.default = JSON.stringify("search");
                      }
                      result.fields.push(field);
                    }
                    result.slots = input.slots.filter(
                      (s) => runtime === "elements" || s.name !== "startAddon",
                    );
                    result.events.push(...input.events);
                  }
                }
                // A public barrel may export a handwritten implementation (React
                // Select) instead of the generator's styled part. Consult its type.
                if (runtime === "react") {
                  const names = reactProps(part.name);
                  if (!names) throw new Error(`Missing React declaration for ${part.name}`);
                  result.fields = result.fields.filter((field) => names.has(field.name));
                  result.events = result.events.filter((event) => names.has(event));
                  result.slots = result.slots.filter((slot) => names.has(slot.name));
                }
                return result;
              })
          : manual(component, runtime);
    // A component may override its controller (e.g. AutoComplete and Combobox).
    // Keep documented, contextual defaults only when the plan supplies no literal.
    const rootName = plan?.parts.find((part) => part.root)?.name;
    if (rootName) {
      for (const prop of component.props) {
        const literal = byRuntime.react
          ?.find((part) => part.source === rootName)
          ?.fields.find((f) => f.source === prop.name)?.default;
        if (literal !== undefined) prop.default = literal;
      }
      for (const group of Object.values(byRuntime)) {
        const rootPart = group.find((part) => part.source === rootName);
        for (const field of rootPart?.fields ?? []) {
          const declared = component.props.find((prop) => prop.name === field.source);
          if (field.default === undefined && declared?.default !== undefined)
            field.default = declared.default;
        }
      }
    }
    out[component.name] = byRuntime;
  }
  return out;
}
