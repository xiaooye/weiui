import { design } from "./catalog.generated.js";

export type Component = keyof typeof design;
export type Scalar = boolean | string | number;
export interface Field {
  readonly key: string;
  readonly type: "boolean" | "string" | "number" | "integer";
  readonly enum?: readonly (string | number)[];
  readonly minimum?: number;
  readonly maximum?: number;
  readonly default?: Scalar;
}
export const components = Object.keys(design) as Component[];
export const isComponent = (name: string): name is Component => Object.hasOwn(design, name);
export const catalog: Readonly<
  Record<
    Component,
    {
      readonly fields: readonly Field[];
      readonly children: "nodes" | "text" | "none";
      readonly accepts: readonly Component[];
      readonly tag: string;
      readonly state?: "checked";
      readonly defaults?: Readonly<Record<string, Scalar>>;
    }
  >
> = design;

export const isContainer = (component: Component) => catalog[component].children === "nodes";

/** Resolve the blueprint tag from constrained fields only, never from arbitrary user markup. */
export function contentTag(component: Component, props: Readonly<Record<string, Scalar>>) {
  const entry = catalog[component];
  const tag = entry.tag.replace(/\{(\w+)\}/g, (_, key: string) => {
    const field = entry.fields.find((item) => item.key === key);
    const value = props[key] ?? field?.default;
    if (typeof value === "boolean" || value === undefined || !field?.enum?.includes(value))
      throw new Error(`Invalid tag field ${key}`);
    return String(value);
  });
  if (!/^[a-z][a-z0-9]*$/.test(tag)) throw new Error("Invalid content tag");
  return tag;
}

interface ElementPart {
  tag: string;
  attrs: Record<string, Scalar>;
  text?: string;
}

/** Light DOM consumed by Elements. The HTML exporter and the DOM preview use identical parts. */
export function elementParts(node: {
  component: Component;
  props: Readonly<Record<string, Scalar>>;
  checked?: boolean;
  text?: string;
}) {
  const { component, checked, text } = node;
  const attrs = { ...node.props };
  const entry = catalog[component];
  const parts: ElementPart[] = [];
  if (entry.state === "checked") {
    attrs.checked = checked === true;
    parts.push(
      {
        tag: "input",
        attrs: { type: "checkbox", checked: attrs.checked, disabled: attrs.disabled === true },
      },
      { tag: "label", attrs: {}, text: String(attrs.label ?? "") },
    );
    delete attrs.label;
  } else if (entry.children === "text") {
    const inner = { ...entry.defaults };
    for (const key of Object.keys(inner)) delete attrs[key];
    if (attrs.disabled === true) inner.disabled = true;
    parts.push({ tag: contentTag(component, attrs), attrs: inner, text });
  }
  return { tag: `wui-${component.toLowerCase()}`, attrs, parts };
}
