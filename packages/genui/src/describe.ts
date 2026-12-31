/*
 * The catalog as plain text for a system prompt: the format in a few lines, every component with
 * its props, children and events, the actions, the rules. Shorter than the schema; the schema
 * still decides.
 */

import type { Catalog } from "./catalog/catalog";
import type { CatalogComponent, PropType } from "./catalog/types";
import { describeOps } from "./expr";
import { atPropsOf, MOTION_MAX_STAGGER, MOTION_WORDS } from "./fields";
import { GENUI_FORMAT, ROOM_SIZE_NAMES } from "./format";
import { boxlessReason, LAYOUT_MAX_LAYER, LAYOUT_MAX_SPAN, LAYOUT_MAX_UNITS } from "./layout/rules";
import type { ParamsSchema } from "./params";

function typeText(type: PropType): string {
  switch (type.type) {
    case "string":
      if (type.enum !== undefined) return type.enum.join("|");
      if (type.format === "url") return "url";
      if (type.format === "image") return "https image url";
      if (type.format === "date") return "date YYYY-MM-DD";
      return "text";
    case "number":
    case "integer": {
      const name = type.type === "integer" ? "int" : "number";
      if (type.enum !== undefined) return type.enum.join("|");
      return type.minimum !== undefined && type.maximum !== undefined
        ? `${name} ${type.minimum}-${type.maximum}`
        : name;
    }
    case "boolean":
      return "bool";
    case "array":
      return `${typeText(type.items)}[]`;
    case "record":
      return type.fields === undefined
        ? "{key: text|number|bool|null}"
        : `{${Object.entries(type.fields)
            .map(
              ([key, field]) =>
                `${key}${type.required?.includes(key) ? "" : "?"}: ${typeText(field)}`,
            )
            .join(", ")}}`;
    case "dateOrRange":
      return "date, or {start,end} in range mode";
    case "union":
      return type.of.map(typeText).join("|");
    case "json":
      return "any JSON";
  }
}

function paramsText(schema: ParamsSchema | undefined): string {
  if (schema === undefined) return "no params";
  if (schema.type !== "object" || schema.properties === undefined) return schema.type ?? "any";
  const required = new Set(schema.required ?? []);
  const fields = Object.entries(schema.properties).map(([name, property]) => {
    const type =
      property.enum !== undefined
        ? property.enum.map((item) => JSON.stringify(item)).join("|")
        : (property.type ?? "any");
    return `${name}${required.has(name) ? "" : "?"}: ${type}`;
  });
  return `params { ${fields.join(", ")} }`;
}

function childrenText(entry: CatalogComponent, flow: ReadonlySet<string>): string {
  switch (entry.children) {
    case "none":
      return "no children";
    case "text":
      return "children: text";
    case "node":
      return `children: the id of one ${[...entry.accepts].join("|")}`;
    default: {
      const own = [...entry.accepts].filter((name) => !flow.has(name));
      const all = [...flow].every((name) => entry.accepts.has(name));
      const names = all ? [...own, "any component"] : [...entry.accepts];
      const ids = names.length > 0 ? `ids of ${names.join(", ")}` : "ids";
      return entry.children === "text-or-nodes" ? `children: text, or ${ids}` : `children: ${ids}`;
    }
  }
}

/** The `layout` field, said once: its keys, values and bounds, and where it does not apply. */
function layoutText(entries: readonly CatalogComponent[]): string {
  const containers = entries.filter((entry) => entry.flow !== undefined).map((entry) => entry.name);
  const boxless = entries
    .filter((entry) => boxlessReason(entry.name) !== undefined)
    .map((entry) => entry.name);
  return [
    `"layout" sizes and places a node: width/height "hug"|"fill"|L; minWidth/maxWidth/minHeight/maxHeight L; align start|center|end|stretch (itself, across its parent's axis); span {columns?,rows?} 1-${LAYOUT_MAX_SPAN} (in a Grid); position "absolute" with inset {top?,bottom?,start?,end?} of L and layer 0-${LAYOUT_MAX_LAYER}.`,
    containers.length > 0
      ? ` On ${containers.join(", ")} only: padding L|{top?,bottom?,start?,end?}; how they place their children is their props (alignItems, justifyContent…), not layout.`
      : "",
    ` L: spacing units 0-${LAYOUT_MAX_UNITS} (1 = 4px) or "0%"-"100%"; no px, no CSS.`,
    boxless.length > 0 ? ` No layout on ${boxless.join(", ")}.` : "",
  ].join("");
}

/** `at` and `show`, said once. */
function roomText(entries: readonly CatalogComponent[]): string {
  const takes = entries.flatMap((entry) => {
    const props = atPropsOf(entry);
    return props.length === 0 ? [] : [`${entry.name}: ${props.join(", ")}`];
  });
  return [
    `Layout follows the width of the room a node stands in, not of the window. Sizes: ${ROOM_SIZE_NAMES.join(", ")} (from 400, 640, 768, 1024, 1280, 1536, 2048px up). "show":{"from"?:size,"until"?:size} shows a node only from, or only below, a size.`,
    takes.length > 0
      ? ` "at":{"md":{…}} sets props from a size up, over the node's own (${takes.join("; ")}).`
      : "",
  ].join("");
}

const MOTION_TEXT = `"motion" says how a node comes and goes with its when or each: {${Object.entries(
  MOTION_WORDS,
)
  .map(([key, words]) => `"${key}"?: ${words.join("|")}`)
  .join(
    ", ",
  )}, "appear"?: bool (also when first shown), "stagger"?: ms 0-${MOTION_MAX_STAGGER} between items of each, "shift"?: bool (on a Stack, Grid or List: children glide when reordered)}.`;

/** The catalog, described for a model. */
export function describeCatalog(catalog: Catalog): string {
  const entries = [...catalog.components.values()];
  const flow = new Set(
    entries
      .filter((entry) => entry.part === undefined && entry.kind !== "part")
      .map((entry) => entry.name),
  );
  const lines: string[] = [
    `Write the interface as JSON: {"version":"${GENUI_FORMAT}","locale"?:"en","root":id,"nodes":[…],"data":{…}}.`,
    `A node: {"id","component","slot"?,"when"?,"each"?,"props"?,"bind"?,"children"?,"on"?,"loading"?,"error"?,"live"?${catalog.layout ? ',"layout"?,"at"?,"show"?' : ""}${catalog.motion ? ',"motion"?' : ""}}, fields in this order. Ids start with a letter (letters, digits, _ -). children: a node's text, or the ids of its child nodes in order.`,
    'Write root first and parents before their children. Values the user edits go in data; bind a prop to them with a reference: "bind":{"value":"/form/email"}. A (state) prop binds only to a reference.',
    'Events name a declared action: "on":{"press":{"action":"save","params":{…}}}; a param may be an expression. A node with on.submit is a form: its handler gets the values of the controls inside. Nothing else runs.',
    'Repeat a node per item of a list: "each":{"in":"/items","key":"/id","as":"item","empty":"no-items"}. Inside it, "0/name" (or "$item/name") reads the item, "0#" its index, "1/…" the item of the repeat around it. key: a pointer into each item that stays the same; empty: a node shown instead when there are no items.',
    'Compute with expressions, never code: {"ref":"/path"} reads data, {"op":name,"args":[…],"options":{…}} computes, {"literal":…} is a value as written; a string in args is text. Use them in bind, in when (shown while true), loading (a placeholder while true), error (text shown instead, or true), and in params.',
    '"live":"polite"|"assertive" reads a node\'s changes aloud.',
    ...(catalog.layout ? [layoutText(entries), roomText(entries)] : []),
    ...(catalog.motion ? [MOTION_TEXT] : []),
    "No HTML, no scripts, no styles: text is shown as text. Links: absolute " +
      catalog.links.allowedProtocols.map((protocol) => protocol.replace(/:$/, "")).join("/") +
      " URLs only." +
      (catalog.allowImage === undefined
        ? " Images are not shown."
        : " Images: https URLs the host allows."),
    `At most ${catalog.limits.maxNodes} nodes, ${catalog.limits.maxDepth} levels, ${catalog.limits.maxStringLength} characters per string, ${catalog.limits.maxItems} items per repeat, ${catalog.limits.maxRenderedNodes} nodes shown in all.`,
    "",
    "Components:",
  ];
  for (const entry of entries) {
    const props = Object.entries(entry.props).map(([name, def]) => {
      const mark = def.required === true ? "" : "?";
      const state = name === entry.state ? " (state)" : "";
      return `${name}${mark}: ${typeText(def.type)}${state}`;
    });
    const parts = [
      `${entry.name}${entry.parent === undefined ? "" : ` (in ${entry.parent})`}: ${entry.description.replace(/\.$/, "")}`,
      props.length > 0 ? `props ${props.join(", ")}` : "",
      childrenText(entry, flow),
      Object.keys(entry.slots).length > 0
        ? `slots ${Object.entries(entry.slots)
            .map(([slot, names]) => `${slot}: ${[...names].join("|")}`)
            .join(", ")}`
        : "",
      entry.events.length > 0 ? `events ${entry.events.join(", ")}` : "",
      // An opt-in component's risk, once: what the host allowed it despite.
      entry.optIn === undefined ? "" : `Opt-in, mind the risk: ${entry.optIn.risk}`,
    ].filter((part) => part !== "");
    lines.push(`- ${parts.join(". ")}.`);
  }
  lines.push("", "Operators:", ...describeOps().map((line) => `- ${line}`));
  if (catalog.actions.size > 0) {
    lines.push("", "Actions:");
    for (const [name, action] of catalog.actions) {
      const confirm = action.destructive === true ? " The user is asked to confirm first." : "";
      lines.push(
        `- ${name}: ${action.description ?? ""} ${paramsText(action.params).trimEnd()}.${confirm}`,
      );
    }
  } else {
    lines.push("", 'No actions are declared: give no node an "on".');
  }
  return lines.join("\n");
}
