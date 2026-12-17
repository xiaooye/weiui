import type { WeiAttributeValue, WeiDOMProps } from "../dom";
import type { AnySample } from "./samples";
import type { SpecAttribute, SpecPart } from "./types";

/*
 * The runtime half of the specification: call a controller's part methods across its sample's
 * states and record what each part carries. The declarations' half (options, methods, which part
 * methods need arguments) is read with the TypeScript compiler by `scripts/spec.ts`.
 */

/** A part method, as the declarations tell it. */
export interface PartMethodInfo {
  readonly name: string;
  /** How many arguments it cannot do without. */
  readonly required: number;
  /** Its parameters as written, for a message. */
  readonly parameters: string;
}

export interface IntrospectedController {
  readonly component: string | null;
  readonly parts: readonly SpecPart[];
}

/** Attributes whose value is one of a few words: their values are part of the contract. */
const ENUMERATED =
  /^(?:data-[\w-]+|aria-(?:atomic|autocomplete|busy|checked|current|disabled|expanded|haspopup|hidden|invalid|live|modal|multiselectable|orientation|pressed|readonly|relevant|required|selected|sort)|type|inputmode|autocomplete|dir)$/;
const WORD = /^(?:[a-z][a-z-]*)?$/;
const IMPLIED = new Set(["data-part", "data-wui-component", "role"]);

interface PartRecord {
  methods: Set<string>;
  unmarked: boolean;
  roles: Set<string>;
  attributes: Map<string, WeiAttributeValue[]>;
  listeners: Set<string>;
  style: Set<string>;
}

/** Whether a value makes the attribute present: `undefined` and `null` leave it out. */
function present(value: WeiAttributeValue): value is string | number | boolean {
  return value !== undefined && value !== null;
}

function partNameOf(method: string): string {
  const name = method.slice(3, -5);
  return name.charAt(0).toLowerCase() + name.slice(1);
}

function attribute(name: string, seen: readonly WeiAttributeValue[]): SpecAttribute {
  const words = seen.map(String);
  const booleans = seen.every((value) => typeof value === "boolean");
  const enumerated =
    booleans ||
    (ENUMERATED.test(name) &&
      !name.endsWith("-id") &&
      seen.every(
        (value) => typeof value === "boolean" || (typeof value === "string" && WORD.test(value)),
      ));
  return enumerated ? { name, values: [...new Set(words)].sort() } : { name };
}

/**
 * Calls every part method of the sample's controller in every state, and gathers what the parts
 * carry. Throws, saying what to add to the sample, when a method needs arguments it was not given.
 */
export function introspect(
  name: string,
  sample: AnySample,
  methods: readonly PartMethodInfo[],
): IntrospectedController {
  const args = sample.args ?? {};
  for (const method of Object.keys(args))
    if (!methods.some((known) => known.name === method))
      throw new Error(`sample ${name}: args.${method} names no part method of the controller`);

  const controllers: object[] = [sample.create()];
  for (const enter of Object.values(sample.states ?? {})) {
    const fresh = sample.create();
    enter(fresh);
    controllers.push(fresh);
  }
  for (const make of Object.values(sample.variants ?? {})) controllers.push(make());

  // Parts in the order the controller is written in, which puts the root first: the declarations'
  // order would put a derived controller's own parts before those it inherits.
  const written = Object.keys(controllers[0] ?? {});
  const place = (method: PartMethodInfo) => {
    const index = written.indexOf(method.name);
    return index < 0 ? written.length : index;
  };
  const ordered = [...methods].sort((a, b) => place(a) - place(b));

  const parts = new Map<string, PartRecord>();
  const components = new Set<string>();
  for (const method of ordered) {
    const given = args[method.name];
    if (given === undefined && method.required > 0)
      throw new Error(
        `sample ${name}: give args.${method.name} — it takes (${method.parameters}) — in src/spec/samples.ts`,
      );
    for (const controller of controllers) {
      const calls = typeof given === "function" ? given(controller) : (given ?? []);
      const all = method.required === 0 ? [[], ...calls] : calls;
      const call = (controller as Record<string, unknown>)[method.name];
      if (typeof call !== "function")
        throw new Error(`sample ${name}: the controller has no ${method.name} at run time`);
      for (const callArgs of all) {
        const props = call.apply(controller, callArgs) as WeiDOMProps;
        const attributes = props.attributes ?? {};
        const dataPart = attributes["data-part"];
        const component = attributes["data-wui-component"];
        if (typeof component === "string") components.add(component);
        const key = typeof dataPart === "string" ? dataPart : partNameOf(method.name);
        let record = parts.get(key);
        if (record === undefined) {
          record = {
            methods: new Set(),
            unmarked: typeof dataPart !== "string",
            roles: new Set(),
            attributes: new Map(),
            listeners: new Set(),
            style: new Set(),
          };
          parts.set(key, record);
        }
        record.methods.add(method.name);
        for (const [attributeName, value] of Object.entries(attributes)) {
          if (!present(value)) continue;
          if (attributeName === "role") record.roles.add(String(value));
          if (IMPLIED.has(attributeName)) continue;
          const seen = record.attributes.get(attributeName) ?? [];
          seen.push(value);
          record.attributes.set(attributeName, seen);
        }
        for (const listener of Object.keys(props.listeners ?? {})) record.listeners.add(listener);
        for (const [property, value] of Object.entries(props.style ?? {}))
          if (value !== undefined) record.style.add(property);
      }
    }
  }

  if (components.size > 1)
    throw new Error(
      `${name}: its parts name more than one component: ${[...components].join(", ")}`,
    );
  return {
    component: [...components][0] ?? null,
    parts: [...parts].map(([partName, record]) => ({
      name: partName,
      methods: [...record.methods],
      ...(record.unmarked ? { unmarked: true as const } : {}),
      roles: [...record.roles].sort(),
      attributes: [...record.attributes]
        .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
        .map(([attributeName, seen]) => attribute(attributeName, seen)),
      listeners: [...record.listeners].sort(),
      style: [...record.style].sort(),
    })),
  };
}
