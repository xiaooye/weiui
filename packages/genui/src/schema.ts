/*
 * JSON Schema (draft 2020-12) for a catalog: one for a whole document, one for a patch
 * operation, to hand a model as a tool's input or a structured-output format. Generated from the
 * catalog, so it says exactly what validation accepts as far as a schema can: per-component props
 * with their types and enums, children as text or ids, bindings as data references or expressions
 * (the operator names and argument forms), repeats, events naming declared actions with their
 * parameter schemas. What a schema cannot say (which child may sit in which parent, cycles,
 * dangling ids, URL policy beyond a pattern, an expression's kinds against the prop it feeds,
 * which repeat a reference names) the validator still checks.
 *
 * `compact` drops every description and title: the same constraints in fewer characters.
 */

import type { Catalog } from "./catalog/catalog";
import type { CatalogComponent, PropDef, PropType } from "./catalog/types";
import { DATE_PATTERN } from "./dates";
import { EXPRESSION_OPS } from "./expr";
import { atPropsOf, MOTION_MAX_STAGGER, MOTION_WORDS } from "./fields";
import {
  GEN_EVENTS,
  GENUI_VERSION,
  ID_PATTERN,
  type JsonObject,
  ROOM_SIZE_NAMES,
  VIEW_EVENTS,
} from "./format";
import {
  boxlessReason,
  LAYOUT_MAX_LAYER,
  LAYOUT_MAX_SPAN,
  LAYOUT_MAX_UNITS,
  PERCENT_PATTERN,
} from "./layout/rules";
import type { ParamsSchema } from "./params";
import { REF_PATTERN, REPEAT_NAME_PATTERN } from "./refs";
import { fieldsOf } from "./stream";

export interface SchemaOptions {
  /** No descriptions or titles. @default false */
  readonly compact?: boolean;
}

const DRAFT = "https://json-schema.org/draft/2020-12/schema";
/** A JSON Pointer that goes through no `__proto__`, `constructor` or `prototype`. */
const POINTER_PATTERN = "^(/(?!(__proto__|constructor|prototype)(/|$))[^/]+)+$";

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function propSchema(
  type: PropType,
  catalog: Catalog,
  description: string | undefined,
  full: boolean,
): JsonObject {
  const out: JsonObject = {};
  switch (type.type) {
    case "string": {
      if (type.format === "date") {
        out.$ref = "#/$defs/date";
        break;
      }
      out.type = "string";
      if (type.enum !== undefined) out.enum = [...type.enum];
      else {
        // Compact keeps the safety patterns only (URLs); the validator checks the rest.
        if (full) {
          out.maxLength = Math.min(
            type.maxLength ?? Number.POSITIVE_INFINITY,
            catalog.limits.maxStringLength,
          );
          if (type.pattern !== undefined) out.pattern = type.pattern;
        }
        if (type.format === "url") {
          const protocols = catalog.links.allowedProtocols.map((p) =>
            escapeRegExp(p.replace(/:$/, "")),
          );
          out.pattern = `^(${protocols.join("|")}):`;
        }
        if (type.format === "image") out.pattern = "^https://";
      }
      break;
    }
    case "number":
    case "integer":
      out.type = type.type;
      if (type.enum !== undefined) out.enum = [...type.enum];
      if (full && type.minimum !== undefined) out.minimum = type.minimum;
      if (full && type.maximum !== undefined) out.maximum = type.maximum;
      break;
    case "boolean":
      out.type = "boolean";
      break;
    case "array":
      out.type = "array";
      out.items = propSchema(type.items, catalog, undefined, full);
      if (full) out.maxItems = type.maxItems ?? 100;
      break;
    case "dateOrRange":
      out.$ref = "#/$defs/dates";
      break;
    case "record":
      out.type = "object";
      if (type.fields === undefined) {
        out.additionalProperties = { type: ["string", "number", "boolean", "null"] };
      } else {
        out.properties = Object.fromEntries(
          Object.entries(type.fields).map(([key, field]) => [
            key,
            propSchema(field, catalog, undefined, full),
          ]),
        );
        if (type.required !== undefined) out.required = [...type.required];
        out.additionalProperties = false;
      }
      break;
    case "union":
      out.anyOf = type.of.map((one) => propSchema(one, catalog, undefined, full));
      break;
    case "json":
      break;
  }
  if (full && description !== undefined) out.description = description;
  return out;
}

/** An action's parameters: each one as the host declared it, or an expression that computes it. */
function paramsSchema(schema: ParamsSchema | undefined, full: boolean): JsonObject {
  if (schema === undefined)
    return { type: "object", additionalProperties: false, maxProperties: 0 };
  const top = strip(schema, full);
  if (top.properties !== undefined) {
    top.properties = Object.fromEntries(
      Object.entries(top.properties as Record<string, JsonObject>).map(([name, property]) => [
        name,
        { anyOf: [property, { $ref: "#/$defs/computed" }] },
      ]),
    );
  }
  return top;
}

function strip(schema: ParamsSchema, full: boolean): JsonObject {
  const strip = (value: ParamsSchema): JsonObject => {
    const out: JsonObject = {};
    for (const [key, item] of Object.entries(value)) {
      if (!full && (key === "description" || key === "title")) continue;
      if (key === "properties") {
        out.properties = Object.fromEntries(
          Object.entries(item as Record<string, ParamsSchema>).map(([name, property]) => [
            name,
            strip(property),
          ]),
        );
      } else if (key === "items") out.items = strip(item as ParamsSchema);
      else out[key] = item as JsonObject[string];
    }
    return out;
  };
  return strip(schema);
}

const VERSION_PATTERN = `^${GENUI_VERSION}(\\.(0|[1-9][0-9]{0,3}))?$`;

function nodeSchema(
  entry: CatalogComponent,
  catalog: Catalog,
  slotNames: ReadonlySet<string>,
  full: boolean,
): JsonObject {
  // Compact: what every node has is said once, in `$defs/node`; a node adds its own.
  const properties: JsonObject = full
    ? { id: { $ref: "#/$defs/id" }, component: { const: entry.name } }
    : { component: { const: entry.name } };
  // Right after the component: a model writes properties in schema order, and a streamed node
  // says early which slot it fills.
  if (slotNames.has(entry.name)) {
    const slots = [...catalog.components.values()].flatMap((parent) =>
      Object.entries(parent.slots)
        .filter(([, accepts]) => accepts.has(entry.name))
        .map(([slot]) => slot),
    );
    properties.slot = { enum: [...new Set(slots)] };
  }
  // Then whether and how often it shows: a streamed node is held until these are whole, so a
  // model that writes them early shows the node early.
  if (full) {
    properties.when = { $ref: "#/$defs/binding" };
    properties.each = { $ref: "#/$defs/each" };
  }
  const required = full ? ["id", "component"] : [];
  const propNames = Object.keys(entry.props);
  if (propNames.length > 0) {
    const props: JsonObject = {};
    const requiredProps: string[] = [];
    for (const [name, def] of Object.entries(entry.props)) {
      props[name] = propSchema(def.type, catalog, def.description, full);
      if (def.required === true) requiredProps.push(name);
    }
    properties.props = {
      type: "object",
      properties: props,
      additionalProperties: false,
      ...(requiredProps.length > 0 ? { required: requiredProps } : {}),
    };
    if (requiredProps.length > 0) required.push("props");
  }
  const bindable = [
    ...propNames,
    ...(entry.children === "text" || entry.children === "text-or-nodes" ? ["children"] : []),
  ];
  if (full) {
    if (bindable.length > 0) {
      properties.bind = {
        type: "object",
        properties: Object.fromEntries(bindable.map((name) => [name, { $ref: "#/$defs/binding" }])),
        additionalProperties: false,
      };
    }
    properties.loading = { $ref: "#/$defs/binding" };
    properties.error = { $ref: "#/$defs/binding" };
    properties.live = { enum: ["polite", "assertive"] };
    if (catalog.layout && boxlessReason(entry.name) === undefined) {
      properties.layout = { $ref: "#/$defs/layout" };
    }
    if (catalog.layout) properties.show = { $ref: "#/$defs/show" };
    if (catalog.motion) properties.motion = { $ref: "#/$defs/motion" };
  }
  const atNames = catalog.layout ? atPropsOf(entry) : [];
  if (atNames.length > 0) {
    const own: JsonObject = {
      type: "object",
      properties: Object.fromEntries(
        atNames.map((name) => [
          name,
          propSchema((entry.props[name] as PropDef).type, catalog, undefined, full),
        ]),
      ),
      additionalProperties: false,
    };
    properties.at = {
      type: "object",
      properties: Object.fromEntries(ROOM_SIZE_NAMES.map((size) => [size, own])),
      additionalProperties: false,
    };
  }
  const text: JsonObject = full
    ? { type: "string", maxLength: catalog.limits.maxTextLength }
    : { type: "string" };
  const ids: JsonObject = { $ref: "#/$defs/children" };
  if (entry.children === "text") properties.children = text;
  else if (entry.children === "nodes") properties.children = ids;
  else if (entry.children === "text-or-nodes") properties.children = { anyOf: [text, ids] };
  else if (entry.children === "node") {
    properties.children = {
      type: "array",
      items: { $ref: "#/$defs/id" },
      minItems: 1,
      maxItems: 1,
    };
  }
  // No children of its own, but slots: what fills a slot is listed among its children.
  else if (Object.keys(entry.slots).length > 0) properties.children = ids;
  const events = entry.events.filter((event) => VIEW_EVENTS.includes(event));
  if (events.length > 0 && (catalog.actions.size > 0 || catalog.trusted)) {
    properties.on = {
      type: "object",
      properties: Object.fromEntries(events.map((event) => [event, { $ref: "#/$defs/handler" }])),
      additionalProperties: false,
    };
  }
  if (!full) {
    return {
      $ref: "#/$defs/node",
      type: "object",
      properties,
      ...(required.length > 0 ? { required } : {}),
      unevaluatedProperties: false,
    };
  }
  const node: JsonObject = { type: "object", properties, required, additionalProperties: false };
  node.description =
    entry.parent === undefined
      ? entry.description
      : `${entry.description} Sits directly in ${entry.parent}.`;
  return node;
}

function definitions(catalog: Catalog, full: boolean): JsonObject {
  const defs: JsonObject = {
    id: { type: "string", pattern: ID_PATTERN },
    children: {
      type: "array",
      items: { $ref: "#/$defs/id" },
      maxItems: catalog.limits.maxChildren,
    },
    pointer: { type: "string", pattern: POINTER_PATTERN },
    ref: { type: "string", pattern: REF_PATTERN },
    expr: {
      anyOf: [
        { type: "string" },
        { type: "number" },
        { type: "boolean" },
        { type: "null" },
        { type: "array", items: { $ref: "#/$defs/expr" } },
        { $ref: "#/$defs/computed" },
      ],
    },
    computed: {
      anyOf: [
        {
          type: "object",
          properties: { ref: { $ref: "#/$defs/ref" } },
          required: ["ref"],
          additionalProperties: false,
        },
        {
          type: "object",
          properties: {
            op: { enum: [...EXPRESSION_OPS] },
            args: { type: "array", items: { $ref: "#/$defs/expr" } },
            options: { type: "object" },
          },
          required: ["op"],
          additionalProperties: false,
        },
        {
          type: "object",
          properties: { literal: {} },
          required: ["literal"],
          additionalProperties: false,
        },
      ],
    },
    binding: { anyOf: [{ $ref: "#/$defs/ref" }, { $ref: "#/$defs/computed" }] },
    date: { type: "string", pattern: DATE_PATTERN },
    dates: {
      anyOf: [
        { $ref: "#/$defs/date" },
        {
          type: "object",
          properties: { start: { $ref: "#/$defs/date" }, end: { $ref: "#/$defs/date" } },
          required: ["start", "end"],
          additionalProperties: false,
        },
      ],
    },
    each: {
      type: "object",
      properties: {
        in: { $ref: "#/$defs/ref" },
        as: { type: "string", pattern: REPEAT_NAME_PATTERN },
        key: { type: "string" },
        empty: { $ref: "#/$defs/id" },
      },
      required: ["in"],
      additionalProperties: false,
    },
  };
  if (!full) {
    defs.node = {
      type: "object",
      properties: {
        id: { $ref: "#/$defs/id" },
        component: { type: "string" },
        when: { $ref: "#/$defs/binding" },
        each: { $ref: "#/$defs/each" },
        bind: { type: "object", additionalProperties: { $ref: "#/$defs/binding" } },
        loading: { $ref: "#/$defs/binding" },
        error: { $ref: "#/$defs/binding" },
        live: { enum: ["polite", "assertive"] },
      },
      required: ["id", "component"],
    };
    if (catalog.layout) {
      Object.assign((defs.node as JsonObject).properties as JsonObject, {
        layout: { $ref: "#/$defs/layout" },
        show: { $ref: "#/$defs/show" },
      });
    }
    if (catalog.motion) {
      ((defs.node as JsonObject).properties as JsonObject).motion = { $ref: "#/$defs/motion" };
    }
  }
  if (catalog.layout) {
    const size: JsonObject = { enum: [...ROOM_SIZE_NAMES] };
    defs.show = {
      type: "object",
      properties: { from: size, until: size },
      additionalProperties: false,
    };
  }
  if (catalog.motion) {
    defs.motion = {
      type: "object",
      properties: {
        ...Object.fromEntries(
          Object.entries(MOTION_WORDS).map(([key, words]) => [key, { enum: [...words] }]),
        ),
        appear: { type: "boolean" },
        stagger: { type: "integer", minimum: 0, maximum: MOTION_MAX_STAGGER },
        shift: { type: "boolean" },
      },
      additionalProperties: false,
    };
  }
  if (catalog.layout) Object.assign(defs, layoutDefinitions(full));
  if (full) {
    (defs.id as JsonObject).description = "A node id, unique in the document.";
    (defs.pointer as JsonObject).description = 'A JSON Pointer into data, such as "/form/email".';
    (defs.date as JsonObject).description = "A calendar date, ISO 8601: 2026-03-01.";
    (defs.dates as JsonObject).description =
      'A date, or in range mode a range: { "start": "2026-03-01", "end": "2026-03-07" }.';
    (defs.ref as JsonObject).description =
      'Where a value is in data: "/a/b" from the root; "0/b" in the item a repeat shows, "1/b" in the item of the repeat around that; "$name/b" in the item of the repeat named name; "0#" or "$name#" for the item\'s index.';
    (defs.computed as JsonObject).description =
      'An expression: { "ref": … } reads data, { "op": …, "args": […], "options": {…} } computes, { "literal": … } is a value as written. A string in args is text, not a reference.';
    (defs.binding as JsonObject).description =
      "A data reference, or an expression computed from data whenever it changes.";
    (defs.each as JsonObject).description =
      "Shows the node once per item of the list at in. Inside, 0/field (or $as/field) reads the item. key: a pointer into each item that stays the same when the list changes. empty: a node shown when the list has no items.";
  }
  if (catalog.actions.size > 0) {
    defs.handler = {
      anyOf: [...catalog.actions].map(([name, action]) => {
        const handler: JsonObject = {
          type: "object",
          properties: { action: { const: name }, params: paramsSchema(action.params, full) },
          required: action.params?.required?.length ? ["action", "params"] : ["action"],
          additionalProperties: false,
        };
        if (full && action.description !== undefined) handler.description = action.description;
        return handler;
      }),
    };
  }
  const slotNames = new Set<string>();
  for (const parent of catalog.components.values()) {
    for (const accepts of Object.values(parent.slots))
      for (const name of accepts) slotNames.add(name);
  }
  for (const entry of catalog.components.values()) {
    defs[entry.name] = nodeSchema(entry, catalog, slotNames, full);
  }
  return defs;
}

/** A node's `layout`, said once: the validator adds what depends on the component and its parent. */
function layoutDefinitions(full: boolean): JsonObject {
  const length = { $ref: "#/$defs/layoutLength" };
  const size = { anyOf: [{ enum: ["hug", "fill"] }, length] };
  const align = { enum: ["start", "center", "end", "stretch"] };
  const count = { type: "integer", minimum: 1, maximum: LAYOUT_MAX_SPAN };
  const layout: JsonObject = {
    type: "object",
    properties: {
      width: size,
      height: size,
      minWidth: length,
      maxWidth: length,
      minHeight: length,
      maxHeight: length,
      align,
      span: {
        type: "object",
        properties: { columns: count, rows: count },
        additionalProperties: false,
      },
      position: { const: "absolute" },
      inset: { $ref: "#/$defs/layoutSides" },
      layer: { type: "integer", minimum: 0, maximum: LAYOUT_MAX_LAYER },
      padding: { anyOf: [length, { $ref: "#/$defs/layoutSides" }] },
    },
    additionalProperties: false,
  };
  const layoutLength: JsonObject = {
    anyOf: [
      { type: "integer", minimum: 0, maximum: LAYOUT_MAX_UNITS },
      { type: "string", pattern: PERCENT_PATTERN },
    ],
  };
  if (full) {
    layout.description =
      'The node\'s box. width/height: "hug" (its content\'s size), "fill" (the space its parent gives that way) or a length. align: itself across its parent\'s axis. span: cells in a Grid parent. position "absolute": out of flow, placed by inset against its parent, layer stacks it (inset and layer only then). padding: on a Stack or Grid only; how a Stack or Grid places its children is its props (alignItems, justifyContent…), not its layout.';
    layoutLength.description = `Spacing units, 0–${LAYOUT_MAX_UNITS} (one unit is 4px by default), or a percentage "0%"–"100%". No px or CSS.`;
  }
  return {
    layoutLength,
    layoutSides: {
      type: "object",
      properties: { top: length, bottom: length, start: length, end: length },
      additionalProperties: false,
    },
    layout,
  };
}

/** Any node of the catalog. */
const anyNode = (catalog: Catalog): JsonObject => {
  const anyOf = [...catalog.components.keys()].map((name) => ({ $ref: `#/$defs/${name}` }));
  return { anyOf };
};

/** The schema of a whole document. */
export function documentSchema(catalog: Catalog, options: SchemaOptions = {}): JsonObject {
  const full = options.compact !== true;
  const schema: JsonObject = {
    $schema: DRAFT,
    type: "object",
    properties: {
      version: { anyOf: [{ const: GENUI_VERSION }, { type: "string", pattern: VERSION_PATTERN }] },
      locale: { type: "string", maxLength: 35 },
      root: { $ref: "#/$defs/id" },
      nodes: { type: "array", items: anyNode(catalog), maxItems: catalog.limits.maxNodes },
      data: { type: "object" },
    },
    required: ["version", "root", "nodes"],
    additionalProperties: false,
    $defs: definitions(catalog, full),
  };
  if (full) {
    schema.title = "WeiUI interface";
    schema.description =
      "An interface as a flat list of nodes. Write root, then nodes parents first; children list ids. Values the user edits live in data and are bound with bind; computed values, conditions (when) and repeats (each) read data too.";
  }
  return schema;
}

/** The schema of one patch operation. With `list`, of `{ ops: [operation, …] }`, for a tool call. */
export function patchSchema(
  catalog: Catalog,
  options: SchemaOptions & { readonly list?: boolean } = {},
): JsonObject {
  const full = options.compact !== true;
  const id = { $ref: "#/$defs/id" };
  const scalars = ["string", "number", "boolean", "null"].map((type) => ({ type }));
  const value = { anyOf: [...scalars, { type: "array", items: { anyOf: scalars } }] };
  const op = (
    name: string,
    properties: JsonObject,
    required: string[],
    description: string,
  ): JsonObject => {
    const out: JsonObject = {
      type: "object",
      properties: { op: { const: name }, ...properties },
      required: ["op", ...required],
      additionalProperties: false,
    };
    if (full) out.description = description;
    return out;
  };
  const propNames = [
    ...new Set([...catalog.components.values()].flatMap((entry) => Object.keys(entry.props))),
  ];
  const ops: JsonObject[] = [
    op(
      "add",
      { node: anyNode(catalog), parent: id, index: { type: "integer", minimum: 0 } },
      ["node"],
      "Adds a node, and appends it to parent's children when parent is given.",
    ),
    op(
      "set",
      { id, prop: { enum: propNames }, value },
      ["id", "prop", "value"],
      "Sets one prop; null removes it.",
    ),
    op(
      "text",
      { id, text: { type: "string", maxLength: catalog.limits.maxTextLength } },
      ["id", "text"],
      "Replaces a node's text.",
    ),
    op(
      "append",
      { id, text: { type: "string", maxLength: catalog.limits.maxTextLength } },
      ["id", "text"],
      "Appends to a node's text.",
    ),
    op(
      "child",
      { id, child: id, index: { type: "integer", minimum: 0 } },
      ["id", "child"],
      "Appends child to id's children, or inserts it at index.",
    ),
    op("remove", { id }, ["id"], "Removes a node and everything in it."),
    op(
      "data",
      { path: { $ref: "#/$defs/pointer" }, value: {} },
      ["path", "value"],
      "Sets a value in data; null removes it.",
    ),
    op(
      "move",
      { from: { $ref: "#/$defs/pointer" }, path: { $ref: "#/$defs/pointer" } },
      ["from", "path"],
      'Moves a value in data, as JSON Patch does: into a list at an index (or "-" for its end), else to the key.',
    ),
    op(
      "field",
      { id, field: { enum: [...fieldsOf(catalog)] }, value: {} },
      ["id", "field", "value"],
      `Sets a node's ${fieldsOf(catalog).join(", ")}; null removes it.`,
    ),
    op("root", { id }, ["id"], "Sets the root node."),
    op(
      "bind",
      {
        id,
        prop: { enum: [...propNames, "children"] },
        path: { anyOf: [{ $ref: "#/$defs/binding" }, { type: "null" }] },
      },
      ["id", "prop", "path"],
      "Binds a prop to data or an expression; null unbinds.",
    ),
  ];
  if (catalog.actions.size > 0) {
    ops.push(
      op(
        "on",
        {
          id,
          event: { enum: [...(catalog.trusted ? VIEW_EVENTS : GEN_EVENTS)] },
          action: { anyOf: [{ enum: [...catalog.actions.keys()] }, { type: "null" }] },
          params: { type: "object", additionalProperties: { $ref: "#/$defs/expr" } },
        },
        ["id", "event", "action"],
        "Answers an event with a declared action; null removes the handler.",
      ),
    );
  }
  const defs = definitions(catalog, full);
  if (options.list === true) {
    const schema: JsonObject = {
      $schema: DRAFT,
      type: "object",
      properties: { ops: { type: "array", items: { anyOf: ops } } },
      required: ["ops"],
      additionalProperties: false,
      $defs: defs,
    };
    if (full) schema.description = "Changes to the interface, applied in order.";
    return schema;
  }
  const schema: JsonObject = { $schema: DRAFT, type: "object", anyOf: ops, $defs: defs };
  if (full) schema.description = "One change to the interface.";
  return schema;
}
