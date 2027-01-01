/*
 * Validation and repair. Every document, stream snapshot and patch passes through here: a node
 * that names an unknown component, a prop the catalog does not hold, a value of the wrong type, a
 * URL the link check refuses, a child where its parent takes none, a cycle, a dangling id, an
 * expression that feeds text to a true-or-false prop, a repeat that names a list it cannot reach:
 * each is a typed error with a path and a hint a model can act on in its next turn. Repair is
 * always the same: drop what is wrong (the prop, the binding, the child edge, the node) and keep
 * the rest.
 */

import { checkLink } from "@weiui/core/ai/links";
import { partIdentity } from "@weiui/core/anatomy";
import type { Catalog } from "./catalog/catalog";
import type { CatalogComponent, PropDef, PropType } from "./catalog/types";
import { isCalendarDate, isDateRange } from "./dates";
import {
  type Checked as CheckedExpression,
  canonicalLocale,
  checkExpression,
  describeKinds,
  type ExprType,
  fitsKinds,
  formOf,
  isComputed,
  maskOfType,
  NULL,
  NUMBER,
  OBJECT,
  type RefUse,
  STRING,
} from "./expr";
import { checkFields, propOf } from "./fields";
import {
  DOCUMENT_FIELDS,
  GENUI_MINOR_VERSION,
  GENUI_VERSION,
  type GenBinding,
  type GenError,
  type GenEvent,
  type GenHandler,
  type GenLive,
  type GenNode,
  type GenRepeat,
  type GenTree,
  genError,
  isValidId,
  type JsonObject,
  type JsonValue,
  NODE_FIELDS,
  parseVersion,
  UNSAFE_KEYS,
  VIEW_EVENTS,
} from "./format";
import { defineOwn, hasOwn, isPlainObject, parsePointer, sanitizeJson } from "./json";
import {
  flowOf,
  type GenLayout,
  type LayoutFlow,
  type LayoutProblem,
  placeProblems,
  validateLayout,
} from "./layout/rules";
import { checkParams, type ParamsSchema } from "./params";
import { type DataRef, isRepeatName, parseRef } from "./refs";

const list = (items: Iterable<string>, max = 30): string => {
  const all = [...items];
  return all.length > max ? `${all.slice(0, max).join(", ")}, …` : all.join(", ");
};

/** What of a node is still being written: those values may be cut short. */
export interface Incomplete {
  readonly props?: ReadonlySet<string>;
  readonly text?: boolean;
  readonly id?: boolean;
  readonly component?: boolean;
}

/** The component of a view that stands for one the application wrote by hand. */
export const BLOCK = "Block";

export interface NodeOptions {
  /** The node is still arriving: missing required props are not yet errors. */
  readonly streaming?: boolean;
  readonly incomplete?: Incomplete;
  /**
   * The document is of a newer minor version than this package: a field it does not know is
   * ignored with a warning, not refused.
   */
  readonly lenient?: boolean;
}

type Checked =
  { readonly value: JsonValue } | { readonly error: GenError } | { readonly hold: true };

/** Whether a string that may still grow can be shown as it is. */
function showsPartial(type: PropType): boolean {
  return (
    type.type === "string" &&
    type.enum === undefined &&
    type.pattern === undefined &&
    type.format === undefined
  );
}

function describeType(type: PropType): string {
  switch (type.type) {
    case "string":
      if (type.enum !== undefined) return `one of ${type.enum.map((v) => `"${v}"`).join(", ")}`;
      if (type.format === "url") return "an absolute http, https or mailto URL";
      if (type.format === "image") return "an https image URL";
      if (type.format === "date") return 'a calendar date, "YYYY-MM-DD"';
      return type.pattern === undefined ? "text" : `text matching ${type.pattern}`;
    case "number":
    case "integer": {
      if (type.enum !== undefined) return `one of ${type.enum.join(", ")}`;
      const range =
        type.minimum !== undefined && type.maximum !== undefined
          ? ` from ${type.minimum} to ${type.maximum}`
          : "";
      return `${type.type === "integer" ? "a whole number" : "a number"}${range}`;
    }
    case "boolean":
      return "true or false";
    case "array":
      return `a list of ${describeType(type.items)}`;
    case "dateOrRange":
      return 'a calendar date, "YYYY-MM-DD", or a range { "start": date, "end": date }';
    case "record":
      return type.fields === undefined
        ? "an object whose values are text, numbers, true or false, or null"
        : `an object of ${Object.keys(type.fields).join(", ")}`;
    case "union":
      return type.of.map(describeType).join(", or ");
    case "json":
      return "any JSON value";
  }
}

/** `value` checked against `type`: the value to keep (a URL normalized), or why not. */
export function checkValue(
  value: unknown,
  type: PropType,
  catalog: Catalog,
  path: string,
  nodeId: string | undefined,
  partial = false,
): Checked {
  const fail = (code: GenError["code"], message: string, hint = `Give ${describeType(type)}.`) => ({
    error: genError(code, path, message, hint, nodeId),
  });
  switch (type.type) {
    case "string": {
      if (typeof value !== "string")
        return fail("invalid-prop", `Expected text, got ${kind(value)}.`);
      if (partial && !showsPartial(type)) return { hold: true };
      const max = Math.min(
        type.maxLength ?? Number.POSITIVE_INFINITY,
        catalog.limits.maxStringLength,
      );
      if (value.length > max) {
        return fail(
          "too-long",
          `${value.length} characters is more than ${max}.`,
          `Shorten it to ${max}.`,
        );
      }
      if (type.enum !== undefined && !type.enum.includes(value)) {
        return fail("invalid-prop", `"${value.slice(0, 40)}" is not allowed.`);
      }
      if (type.pattern !== undefined && !new RegExp(type.pattern, "u").test(value)) {
        return fail("invalid-prop", `"${value.slice(0, 40)}" does not match ${type.pattern}.`);
      }
      if (catalog.trusted && (type.format === "url" || type.format === "image")) {
        // The application's own address: relative or not, only never code.
        return /^\s*(?:javascript|vbscript):/i.test(value)
          ? fail("unsafe-url", "The URL is code.", "Give an address.")
          : { value };
      }
      if (type.format === "url") {
        const link = checkLink(value, catalog.links);
        if (link === undefined) {
          return fail(
            "unsafe-url",
            "The URL is refused: not absolute, a protocol that is not allowed, or credentials in it.",
            `Give an absolute URL using ${catalog.links.allowedProtocols.join(" ")}, or leave the prop out.`,
          );
        }
        return { value: link.href };
      }
      if (type.format === "image") {
        const image = checkImage(value, catalog);
        if (image === undefined) {
          return fail(
            "unsafe-url",
            "The image source is refused: images load only from https URLs the host allows.",
            "Leave the image out.",
          );
        }
        return { value: image };
      }
      const shown = value.slice(0, 40);
      if (type.format === "date" && !isCalendarDate(value)) {
        return fail("invalid-prop", `"${shown}" is not a calendar date.`);
      }
      return { value };
    }
    case "number":
    case "integer": {
      if (typeof value !== "number" || !Number.isFinite(value)) {
        return fail("invalid-prop", `Expected a number, got ${kind(value)}.`);
      }
      if (type.type === "integer" && !Number.isInteger(value)) {
        return fail("invalid-prop", `${value} is not a whole number.`);
      }
      if (
        (type.minimum !== undefined && value < type.minimum) ||
        (type.maximum !== undefined && value > type.maximum) ||
        (type.enum !== undefined && !type.enum.includes(value))
      ) {
        return fail("invalid-prop", `${value} is out of range.`);
      }
      return { value };
    }
    case "boolean":
      return typeof value === "boolean"
        ? { value }
        : fail("invalid-prop", `Expected true or false, got ${kind(value)}.`);
    case "array": {
      if (!Array.isArray(value))
        return fail("invalid-prop", `Expected a list, got ${kind(value)}.`);
      const max = catalog.trusted ? Number.POSITIVE_INFINITY : (type.maxItems ?? 100);
      if (value.length > max) return fail("invalid-prop", `More than ${max} items.`);
      const out: JsonValue[] = [];
      for (const [index, item] of value.entries()) {
        const checked = checkValue(item, type.items, catalog, `${path}.${index}`, nodeId);
        if ("error" in checked) return checked;
        if ("value" in checked) out.push(checked.value);
      }
      return { value: out };
    }
    case "record": {
      if (!isPlainObject(value))
        return fail("invalid-prop", `Expected an object, got ${kind(value)}.`);
      const out: JsonObject = {};
      for (const required of type.required ?? []) {
        if (!Object.hasOwn(value, required) || value[required] === null)
          return fail("invalid-prop", `"${required}" is missing.`);
      }
      for (const [key, item] of Object.entries(value)) {
        const field =
          type.fields === undefined
            ? undefined
            : Object.hasOwn(type.fields, key)
              ? type.fields[key]
              : null;
        if (field === null) return fail("invalid-prop", `"${key.slice(0, 40)}" is not a field.`);
        if (field === undefined) {
          if (item !== null && typeof item === "object") {
            return fail(
              "invalid-prop",
              `"${key.slice(0, 40)}" holds ${kind(item)}: a record is flat.`,
            );
          }
          const checked =
            item === null || typeof item === "boolean"
              ? { value: item }
              : checkValue(
                  item,
                  typeof item === "number" ? { type: "number" } : { type: "string" },
                  catalog,
                  `${path}.${key}`,
                  nodeId,
                );
          if ("error" in checked) return checked;
          if ("value" in checked) defineOwn(out, key, checked.value);
          continue;
        }
        if (item === null) continue;
        const checked = checkValue(item, field, catalog, `${path}.${key}`, nodeId);
        if ("error" in checked) return checked;
        if ("value" in checked) defineOwn(out, key, checked.value);
      }
      return { value: out };
    }
    case "dateOrRange": {
      if (partial) return { hold: true };
      if (isCalendarDate(value)) return { value };
      if (isDateRange(value)) return { value: { start: value.start, end: value.end } };
      return fail(
        "invalid-prop",
        typeof value === "string"
          ? `"${value.slice(0, 40)}" is not a calendar date.`
          : "Not a date or a range of dates, start not after end.",
      );
    }
    case "union": {
      if (partial && typeof value === "string") return { hold: true };
      for (const one of type.of) {
        const checked = checkValue(value, one, catalog, path, nodeId);
        if ("value" in checked) return checked;
      }
      return fail("invalid-prop", `${kind(value)} is not a value it takes.`);
    }
    case "json":
      return { value: value as JsonValue };
  }
}

function kind(value: unknown): string {
  if (value === null) return "null";
  if (Array.isArray(value)) return "a list";
  if (typeof value === "object") return "an object";
  return typeof value === "string" ? "text" : typeof value;
}

function checkImage(raw: string, catalog: Catalog): string | undefined {
  const link = checkLink(raw, { allowedProtocols: ["https:"] });
  if (link === undefined || catalog.allowImage === undefined) return undefined;
  let allowed = false;
  try {
    allowed = catalog.allowImage(new URL(link.href)) === true;
  } catch {
    allowed = false;
  }
  return allowed ? link.href : undefined;
}

/** Options every expression check of a node shares. */
function exprOptions(catalog: Catalog, path: string, nodeId: string, lenient: boolean) {
  return {
    path,
    nodeId,
    maxSize: catalog.limits.maxExpressionSize,
    maxString: catalog.limits.maxStringLength,
    lenient,
  };
}

/** Whether `value` holds an expression anywhere (handler parameters may). */
function holdsComputed(value: unknown): boolean {
  if (Array.isArray(value)) return value.some(holdsComputed);
  if (isPlainObject(value)) return isComputed(value) || Object.values(value).some(holdsComputed);
  return false;
}

function paramMask(schema: ParamsSchema): number | undefined {
  switch (schema.type) {
    case undefined:
      return undefined;
    case "object":
      return OBJECT;
    case "null":
      return NULL;
    default:
      return maskOfType(schema.type);
  }
}

/**
 * Parameters that hold expressions, checked as far as can be before they run: each expression's
 * form and kinds against the property it fills, every literal against the schema. They are checked
 * again, computed, when the event fires.
 */
function checkParamTemplate(
  value: unknown,
  schema: ParamsSchema,
  path: string,
  nodeId: string,
  catalog: Catalog,
  lenient: boolean,
  errors: GenError[],
  top = false,
): void {
  if (!top && isComputed(value)) {
    const checked = checkExpression(value, exprOptions(catalog, path, nodeId, lenient), errors);
    if (checked === undefined) return;
    const takes = paramMask(schema);
    if (takes !== undefined && !fitsKinds(checked.type, takes | NULL)) {
      errors.push(
        genError(
          "invalid-params",
          path,
          `This expression gives ${describeKinds(checked.type.mask)}; the parameter takes ${schema.type}.`,
          `Give ${schema.type}.`,
          nodeId,
        ),
      );
      return;
    }
    for (const literal of checked.type.literals ?? []) {
      if (literal !== null) errors.push(...checkParams(literal, schema, path, nodeId));
    }
    return;
  }
  if (isPlainObject(value)) {
    if (schema.type !== undefined && schema.type !== "object") {
      errors.push(...checkParams(value as JsonValue, schema, path, nodeId));
      return;
    }
    for (const name of schema.required ?? []) {
      if (!hasOwn(value, name)) {
        errors.push(
          genError(
            "invalid-params",
            `${path}.${name}`,
            `"${name}" is missing.`,
            `Give "${name}".`,
            nodeId,
          ),
        );
      }
    }
    for (const [key, item] of Object.entries(value)) {
      const property =
        schema.properties !== undefined && hasOwn(schema.properties, key)
          ? schema.properties[key]
          : undefined;
      if (property !== undefined) {
        checkParamTemplate(item, property, `${path}.${key}`, nodeId, catalog, lenient, errors);
      } else if (schema.additionalProperties === false) {
        const known = Object.keys(schema.properties ?? {});
        errors.push(
          genError(
            "invalid-params",
            `${path}.${key}`,
            `"${key}" is not a parameter.`,
            known.length > 0 ? `Use only ${known.join(", ")}.` : "Give no parameters.",
            nodeId,
          ),
        );
      }
    }
    return;
  }
  if (Array.isArray(value) && (schema.type === undefined || schema.type === "array")) {
    value.forEach((item, index) => {
      if (schema.items !== undefined) {
        checkParamTemplate(
          item,
          schema.items,
          `${path}.${index}`,
          nodeId,
          catalog,
          lenient,
          errors,
        );
      }
    });
    return;
  }
  errors.push(...checkParams(value as JsonValue, schema, path, nodeId));
}

function checkHandler(
  raw: unknown,
  event: GenEvent,
  catalog: Catalog,
  path: string,
  nodeId: string,
  errors: GenError[],
  lenient: boolean,
): GenHandler | undefined {
  if (!isPlainObject(raw) || typeof raw.action !== "string") {
    errors.push(
      genError(
        "invalid-event",
        path,
        "A handler is { action, params }.",
        'Write { "action": "name" }.',
        nodeId,
      ),
    );
    return undefined;
  }
  // An application that declares no actions names its own functions: any name, any parameters.
  const open = catalog.trusted && catalog.actions.size === 0;
  const action = open ? {} : catalog.actions.get(raw.action);
  if (action === undefined) {
    const declared = [...catalog.actions.keys()];
    errors.push(
      genError(
        "unknown-action",
        `${path}.action`,
        `"${raw.action.slice(0, 64)}" is not an action of this host.`,
        declared.length > 0
          ? `Use one of: ${list(declared)}.`
          : `This host declares no actions; leave on.${event} out.`,
        nodeId,
      ),
    );
    return undefined;
  }
  for (const key of Object.keys(raw)) {
    if (key !== "action" && key !== "params") {
      errors.push(
        genError(
          lenient ? "unknown-field" : "invalid-event",
          `${path}.${key}`,
          `"${key.slice(0, 40)}" is not part of a handler.`,
          lenient ? "A newer version's field: ignored here." : "Use action and params only.",
          nodeId,
          lenient ? "warning" : "error",
        ),
      );
    }
  }
  let params: JsonObject | undefined;
  if (raw.params !== undefined) {
    const copied = sanitizeJson(
      raw.params,
      `${path}.params`,
      errors,
      catalog.limits.maxStringLength,
    );
    if (!isPlainObject(copied)) {
      errors.push(
        genError(
          "invalid-params",
          `${path}.params`,
          "params must be an object.",
          "Write an object.",
          nodeId,
        ),
      );
      return undefined;
    }
    params = copied as JsonObject;
  }
  if (catalog.trusted && action.params === undefined) {
    if (params !== undefined)
      checkComputed(params, `${path}.params`, nodeId, catalog, lenient, errors);
  } else if (params !== undefined && Object.values(params).some(holdsComputed)) {
    if (action.params === undefined) {
      errors.push(
        genError(
          "invalid-params",
          `${path}.params`,
          `"${raw.action}" takes no parameters.`,
          "Leave params out.",
          nodeId,
        ),
      );
      return undefined;
    }
    const before = errors.length;
    checkParamTemplate(
      params,
      action.params,
      `${path}.params`,
      nodeId,
      catalog,
      lenient,
      errors,
      true,
    );
    if (errors.slice(before).some((error) => error.severity === "error")) return undefined;
  } else if (action.params !== undefined) {
    const problems = checkParams(params ?? {}, action.params, `${path}.params`, nodeId);
    if (problems.length > 0) {
      errors.push(...problems);
      return undefined;
    }
  } else if (params !== undefined && Object.keys(params).length > 0) {
    errors.push(
      genError(
        "invalid-params",
        `${path}.params`,
        `"${raw.action}" takes no parameters.`,
        "Leave params out.",
        nodeId,
      ),
    );
    return undefined;
  }
  return params === undefined ? { action: raw.action } : { action: raw.action, params };
}

/** Every expression in `value` (a view's parameters, which have no schema here) checked. */
function checkComputed(
  value: JsonValue,
  path: string,
  nodeId: string,
  catalog: Catalog,
  lenient: boolean,
  errors: GenError[],
): void {
  if (isComputed(value)) {
    checkExpression(value, exprOptions(catalog, path, nodeId, lenient), errors);
    return;
  }
  if (typeof value !== "object" || value === null) return;
  for (const [key, item] of Object.entries(value))
    checkComputed(item, `${path}.${key}`, nodeId, catalog, lenient, errors);
}

function componentHint(catalog: Catalog): string {
  const roots = [...catalog.components.values()].filter((entry) => entry.part === undefined);
  return `Use one of: ${list(
    roots.map((entry) => entry.name),
    60,
  )}.`;
}

function propHint(entry: CatalogComponent, key: string): string {
  if (/^on[A-Z]/.test(key))
    return 'Events are not props: give the node "on": { "press": { "action": … } }.';
  const names = Object.keys(entry.props);
  return names.length > 0
    ? `${entry.name} takes: ${list(names)}.`
    : `${entry.name} takes no props.`;
}

const REF_HINT =
  'Give a data reference: "/path" from the data root, "0/field" for the item a repeat shows, or "$name/field" for a named repeat\'s item; __proto__, constructor and prototype are not allowed.';

/** What a binding feeds: a prop's type, or a node's text. */
type Feeds = { readonly prop: PropDef } | { readonly text: true } | { readonly truth: true };

/**
 * A binding checked: a data reference, or an expression whose kinds fit what it feeds. The
 * binding to keep (copied), or `undefined` with the reason in `errors`.
 */
function checkBinding(
  raw: unknown,
  feeds: Feeds,
  catalog: Catalog,
  path: string,
  nodeId: string,
  lenient: boolean,
  errors: GenError[],
): GenBinding | undefined {
  if (typeof raw === "string") {
    if (parseRef(raw) !== undefined) return raw;
    errors.push(
      genError(
        "invalid-binding",
        path,
        `${JSON.stringify(raw).slice(0, 70)} is not a data reference.`,
        REF_HINT,
        nodeId,
      ),
    );
    return undefined;
  }
  if (!isComputed(raw)) {
    errors.push(
      genError(
        "invalid-binding",
        path,
        formOf(raw) === "value" || formOf(raw) === "list"
          ? "A binding reads data or computes: a value as written belongs in props."
          : "Not a binding.",
        'Give a data reference ("/path"), or an expression: { "ref": … }, { "op": …, "args": […] }.',
        nodeId,
      ),
    );
    return undefined;
  }
  const copied = sanitizeJson(raw, path, errors, catalog.limits.maxStringLength);
  const checked: CheckedExpression | undefined = checkExpression(
    copied,
    exprOptions(catalog, path, nodeId, lenient),
    errors,
  );
  if (checked === undefined || copied === undefined) return undefined;
  if ("truth" in feeds) return copied as GenBinding;
  const takes = "text" in feeds ? STRING | NUMBER : maskOfType(feeds.prop.type.type);
  if (!fitsKinds(checked.type, takes)) {
    errors.push(
      genError(
        "invalid-expression",
        path,
        `This expression gives ${describeKinds(checked.type.mask & 31)}, and ${
          "text" in feeds ? "a node's text" : "this prop"
        } takes ${"text" in feeds ? "text or a number" : describeType(feeds.prop.type)}.`,
        "text" in feeds
          ? 'Make it text: { "op": "concat", … } or { "op": "formatNumber", … }.'
          : typeHint(checked.type, feeds.prop.type),
        nodeId,
      ),
    );
    return undefined;
  }
  if (!("text" in feeds)) {
    for (const literal of checked.type.literals ?? []) {
      if (literal === null) continue;
      const result = checkValue(literal, feeds.prop.type, catalog, path, nodeId);
      if ("error" in result) {
        errors.push(
          genError(
            "invalid-expression",
            path,
            `This expression can give ${JSON.stringify(literal).slice(0, 60)}, which the prop does not take.`,
            `Give ${describeType(feeds.prop.type)} in every branch.`,
            nodeId,
          ),
        );
        return undefined;
      }
    }
  }
  return copied as GenBinding;
}

function typeHint(type: ExprType, wants: PropType): string {
  if (wants.type === "boolean")
    return 'Compare to get true or false: { "op": "eq", "args": [ … ] }, or { "op": "not", … }.';
  if (wants.type === "string")
    return 'Make it text: { "op": "concat", "args": [ … ] }, or { "op": "string", … }.';
  if (wants.type === "number" || wants.type === "integer")
    return type.mask & STRING
      ? 'Read a number: { "op": "number", "args": [ … ] }.'
      : `Give ${describeType(wants)}.`;
  return `Give ${describeType(wants)}.`;
}

function checkRepeat(
  raw: unknown,
  path: string,
  nodeId: string,
  streaming: boolean,
  errors: GenError[],
): GenRepeat | undefined {
  const fail = (at: string, message: string, hint: string) => {
    errors.push(genError("invalid-repeat", at, message, hint, nodeId));
    return undefined;
  };
  if (!isPlainObject(raw)) return fail(path, "each is an object.", 'Write { "in": "/items" }.');
  for (const key of Object.keys(raw)) {
    if (!["in", "as", "key", "empty"].includes(key)) {
      return fail(
        `${path}.${key}`,
        `"${key.slice(0, 40)}" is not part of each.`,
        "Use in, as, key and empty.",
      );
    }
  }
  if (parseRef(raw.in) === undefined) {
    if (streaming && typeof raw.in === "string") return undefined;
    return fail(`${path}.in`, "in is where the list is in data.", REF_HINT);
  }
  if (raw.as !== undefined && !isRepeatName(raw.as)) {
    return fail(
      `${path}.as`,
      `${JSON.stringify(raw.as)?.slice(0, 40)} is not a name.`,
      "A lower-case letter, then letters, digits or _; nested nodes read the item as $name/field.",
    );
  }
  if (raw.key !== undefined && raw.key !== "" && parsePointer(raw.key) === undefined) {
    return fail(
      `${path}.key`,
      `${JSON.stringify(raw.key)?.slice(0, 40)} is not a pointer into the item.`,
      'Give a JSON Pointer into each item, such as "/id"; "" is the item itself.',
    );
  }
  if (raw.empty !== undefined && !isValidId(raw.empty)) {
    return fail(
      `${path}.empty`,
      "empty is a node id.",
      "Give the id of the node to show when the list is empty.",
    );
  }
  const repeat: { in: string; as?: string; key?: string; empty?: string } = {
    in: raw.in as string,
  };
  if (raw.as !== undefined) repeat.as = raw.as as string;
  if (raw.key !== undefined) repeat.key = raw.key as string;
  if (raw.empty !== undefined) repeat.empty = raw.empty as string;
  return repeat;
}

const LIVE: readonly GenLive[] = ["polite", "assertive"];

/**
 * One raw node, validated: the node to keep (bad props, children, bindings and handlers dropped),
 * or none when it has no valid id or names no allowed component. Never throws.
 */
export function validateNode(
  raw: unknown,
  catalog: Catalog,
  path: string,
  options: NodeOptions = {},
): { readonly node: GenNode | undefined; readonly errors: readonly GenError[] } {
  const errors: GenError[] = [];
  const streaming = options.streaming === true;
  const lenient = options.lenient === true;
  const incomplete = options.incomplete ?? {};
  if (!isPlainObject(raw)) {
    errors.push(
      genError("invalid-document", path, "A node is an object.", "Write { id, component, … }."),
    );
    return { node: undefined, errors };
  }
  if (incomplete.id === true || (streaming && raw.id === undefined))
    return { node: undefined, errors };
  if (!isValidId(raw.id)) {
    errors.push(
      genError(
        "invalid-id",
        `${path}.id`,
        `${JSON.stringify(raw.id)?.slice(0, 70)} is not a valid id.`,
        "Ids start with a letter, then letters, digits, _ or -, at most 64 characters.",
      ),
    );
    return { node: undefined, errors };
  }
  const id = raw.id;
  const at = `nodes.${id}`;
  if (incomplete.component === true || (streaming && raw.component === undefined)) {
    return { node: undefined, errors };
  }
  const entry =
    typeof raw.component === "string" ? catalog.components.get(raw.component) : undefined;
  if (entry === undefined || typeof raw.component !== "string") {
    errors.push(
      genError(
        "unknown-component",
        `${at}.component`,
        `${JSON.stringify(raw.component)?.slice(0, 70)} is not a component of this catalog.`,
        componentHint(catalog),
        id,
      ),
    );
    return { node: undefined, errors };
  }
  for (const key of Object.keys(raw)) {
    if (catalog.layout && (key === "layout" || key === "at" || key === "show")) continue;
    if (catalog.motion && key === "motion") continue;
    if (!(NODE_FIELDS as readonly string[]).includes(key)) {
      errors.push(
        genError(
          lenient ? "unknown-field" : "invalid-document",
          `${at}.${key.slice(0, 40)}`,
          `"${key.slice(0, 40)}" is not a field of a node.`,
          lenient
            ? "A newer version's field: ignored here."
            : `A node has ${NODE_FIELDS.join(", ")}${catalog.layout ? ", layout, at, show" : ""}${catalog.motion ? ", motion" : ""}.`,
          id,
          lenient ? "warning" : "error",
        ),
      );
    }
  }

  const props: Record<string, JsonValue> = {};
  if (raw.props !== undefined && !isPlainObject(raw.props)) {
    errors.push(
      genError("invalid-prop", `${at}.props`, "props is an object.", "Write { name: value }.", id),
    );
  } else if (raw.props !== undefined) {
    const rawProps = raw.props as Record<string, unknown>;
    for (const key of Object.keys(rawProps)) {
      if (UNSAFE_KEYS.has(key)) {
        errors.push(
          genError(
            "unsafe-key",
            `${at}.props.${key}`,
            `"${key}" is not allowed.`,
            propHint(entry, key),
            id,
          ),
        );
        continue;
      }
      const def: PropDef | undefined = propOf(entry, key, catalog);
      if (def === undefined) {
        errors.push(
          genError(
            "unknown-prop",
            `${at}.props.${key}`,
            `${entry.name} has no prop "${key.slice(0, 40)}".`,
            propHint(entry, key),
            id,
          ),
        );
        continue;
      }
      if (isPlainObject(rawProps[key]) && isComputed(rawProps[key])) {
        errors.push(
          genError(
            "invalid-prop",
            `${at}.props.${key}`,
            "props hold values as written; an expression goes in bind.",
            `Move it: "bind": { "${key}": … }.`,
            id,
          ),
        );
        continue;
      }
      const checked = checkValue(
        rawProps[key],
        def.type,
        catalog,
        `${at}.props.${key}`,
        id,
        incomplete.props?.has(key) === true,
      );
      if ("error" in checked) errors.push(checked.error);
      else if ("value" in checked) defineOwn(props, key, checked.value);
    }
  }

  const takesText = entry.children === "text" || entry.children === "text-or-nodes";
  const bind: Record<string, GenBinding> = {};
  if (raw.bind !== undefined) {
    if (!isPlainObject(raw.bind)) {
      errors.push(
        genError(
          "invalid-binding",
          `${at}.bind`,
          "bind is an object.",
          'Write { "value": "/path" }.',
          id,
        ),
      );
    } else {
      for (const [prop, value] of Object.entries(raw.bind)) {
        const bindPath = `${at}.bind.${prop.slice(0, 40)}`;
        const isText = prop === "children" && takesText;
        const def = propOf(entry, prop, catalog);
        if (UNSAFE_KEYS.has(prop) || (!isText && def === undefined)) {
          errors.push(
            genError(
              "invalid-binding",
              bindPath,
              prop === "children"
                ? `${entry.name}'s children are nodes, not text to compute.`
                : `${entry.name} has no prop "${prop.slice(0, 40)}" to bind.`,
              prop === "children"
                ? "Bind the text of a Text node inside it."
                : propHint(entry, prop),
              id,
            ),
          );
          continue;
        }
        if (streaming && typeof value === "string" && parseRef(value) === undefined) continue;
        const feeds: Feeds = isText ? { text: true } : { prop: def as PropDef };
        if (
          !catalog.trusted &&
          prop === entry.state &&
          typeof value !== "string" &&
          formOf(value) !== "ref"
        ) {
          errors.push(
            genError(
              "invalid-binding",
              bindPath,
              `${prop} is ${entry.name}'s state: the user changes it, so it binds to a place in data, not to an expression.`,
              'Bind it to a data reference such as "/form/field"; compute other props instead.',
              id,
            ),
          );
          continue;
        }
        const binding = checkBinding(value, feeds, catalog, bindPath, id, lenient, errors);
        if (binding !== undefined) defineOwn(bind, prop, binding);
      }
    }
  }

  for (const [key, def] of Object.entries(entry.props)) {
    if (!streaming && def.required === true && !hasOwn(props, key) && !hasOwn(bind, key)) {
      if (errors.some((error) => error.path === `${at}.props.${key}`)) continue;
      errors.push(
        genError(
          "missing-prop",
          `${at}.props.${key}`,
          `${entry.name} needs "${key}".`,
          `Give ${key}: ${describeType(def.type)}.`,
          id,
        ),
      );
    }
  }

  if (entry.name === BLOCK) {
    if (props.params !== undefined)
      checkComputed(props.params, `${at}.props.params`, id, catalog, lenient, errors);
    if (
      typeof props.name === "string" &&
      catalog.blocks !== undefined &&
      !catalog.blocks.has(props.name)
    ) {
      errors.push(
        genError(
          "unknown-block",
          `${at}.props.name`,
          `"${props.name.slice(0, 64)}" is not a block of this application.`,
          `Use one of: ${list(catalog.blocks)}.`,
          id,
        ),
      );
    }
  }

  const children = checkChildren(raw.children, entry, catalog, at, id, errors);

  let slot: string | undefined;
  if (raw.slot !== undefined) {
    if (isValidId(raw.slot)) slot = raw.slot;
    else if (!(streaming && typeof raw.slot === "string")) {
      errors.push(
        genError(
          "unknown-slot",
          `${at}.slot`,
          "A slot is a name.",
          "Give the slot's name, or leave slot out.",
          id,
        ),
      );
    }
  }

  const on: Partial<Record<GenEvent, GenHandler>> = {};
  if (raw.on !== undefined) {
    if (!isPlainObject(raw.on)) {
      errors.push(
        genError(
          "invalid-event",
          `${at}.on`,
          "on is an object.",
          'Write { "press": { "action": … } }.',
          id,
        ),
      );
    } else {
      for (const [event, handler] of Object.entries(raw.on)) {
        if (!VIEW_EVENTS.includes(event as GenEvent) || !entry.events.includes(event as GenEvent)) {
          errors.push(
            genError(
              "invalid-event",
              `${at}.on.${event.slice(0, 40)}`,
              `${entry.name} has no "${event.slice(0, 40)}" event.`,
              entry.events.length > 0
                ? `${entry.name} has: ${entry.events.join(", ")}.`
                : `${entry.name} has no events.`,
              id,
            ),
          );
          continue;
        }
        if (streaming && isPlainObject(handler) && typeof handler.action !== "string") continue;
        const checked = checkHandler(
          handler,
          event as GenEvent,
          catalog,
          `${at}.on.${event}`,
          id,
          errors,
          lenient,
        );
        if (checked !== undefined) on[event as GenEvent] = checked;
      }
    }
  }

  // A truth: shown while true. An error may also be text, shown in the node's place.
  const truth = (field: "when" | "loading" | "error"): GenBinding | undefined => {
    if (raw[field] === undefined) return undefined;
    if (streaming && typeof raw[field] === "string" && parseRef(raw[field]) === undefined)
      return undefined;
    return checkBinding(
      raw[field],
      { truth: true },
      catalog,
      `${at}.${field}`,
      id,
      lenient,
      errors,
    );
  };
  const when = truth("when");
  const loading = truth("loading");
  const error = truth("error");

  let each: GenRepeat | undefined;
  if (raw.each !== undefined) each = checkRepeat(raw.each, `${at}.each`, id, streaming, errors);

  let live: GenLive | undefined;
  if (raw.live !== undefined) {
    if (LIVE.includes(raw.live as GenLive)) live = raw.live as GenLive;
    else if (!(streaming && typeof raw.live === "string")) {
      errors.push(
        genError(
          "invalid-document",
          `${at}.live`,
          "live is polite or assertive.",
          '"polite" speaks its changes at the next pause; "assertive" at once, for what cannot wait.',
          id,
        ),
      );
    }
  }

  let layout: GenLayout | undefined;
  if (raw.layout !== undefined && catalog.layout) {
    const checked = validateLayout(raw.layout, {
      component: entry.name,
      ...(entry.flow === undefined ? {} : { container: entry.flow }),
    });
    layout = checked.layout;
    // Still arriving, a value may be cut short: what is whole shows, the rest is judged at the end.
    if (!streaming) errors.push(...checked.problems.map((found) => layoutError(found, at, id)));
  }

  const fields = checkFields(
    raw,
    entry,
    catalog,
    at,
    id,
    (value, type, path) => checkValue(value, type, catalog, path, id),
    (value, path) => {
      if (!catalog.trusted || !isComputed(value)) return false;
      checkExpression(value, exprOptions(catalog, path, id, lenient), errors);
      return true;
    },
  );
  // As a layout's: what is whole shows while the node arrives.
  if (!streaming) errors.push(...fields.errors);

  const node: GenNode = {
    id,
    component: entry.name,
    props,
    children,
    slots: {},
    ...(slot === undefined ? {} : { slot }),
    bind,
    on,
    ...(when === undefined ? {} : { when }),
    ...(each === undefined ? {} : { each }),
    ...(loading === undefined ? {} : { loading }),
    ...(error === undefined ? {} : { error }),
    ...(live === undefined ? {} : { live }),
    ...(layout === undefined ? {} : { layout }),
    ...fields.found,
    streaming,
  };
  return { node, errors };
}

function layoutError(found: LayoutProblem, at: string, id: string): GenError {
  const path = found.path === "" ? `${at}.layout` : `${at}.layout.${found.path}`;
  return genError("invalid-layout", path, found.message, found.hint, id);
}

/**
 * `child` with what of its layout its parent's flow refuses left out (`align` against `fill`,
 * `span` outside a grid), and why. A parent whose direction is computed is taken as written: the
 * renderer resolves what it then shows (an explicit `align` wins). The root's parent is a block.
 */
function placeLayout(parent: LayoutFlow, child: GenNode, errors: GenError[]): GenNode {
  if (child.layout === undefined) return child;
  const found = placeProblems(child.layout, parent);
  if (found.length === 0) return child;
  const layout: Record<string, unknown> = { ...child.layout };
  for (const problem of found) {
    delete layout[problem.path];
    errors.push(layoutError(problem, `nodes.${child.id}`, child.id));
  }
  const { layout: _, ...rest } = child;
  return Object.keys(layout).length === 0 ? rest : { ...rest, layout: layout as GenLayout };
}

/** Every data reference a node reads, with where: for the scope checks of `buildTree`. */
export function refsOfNode(node: GenNode): { readonly repeat?: DataRef; readonly own: RefUse[] } {
  const own: RefUse[] = [];
  const at = `nodes.${node.id}`;
  const walk = (value: unknown, path: string) => {
    if (typeof value === "string") return;
    if (Array.isArray(value)) {
      for (const [index, item] of value.entries()) walk(item, `${path}.${index}`);
      return;
    }
    if (!isPlainObject(value)) return;
    const form = formOf(value);
    if (form === "ref") {
      const ref = parseRef(value.ref);
      if (ref !== undefined) own.push({ ref, path: `${path}.ref` });
      return;
    }
    if (form === "literal") return;
    if (form === "op") {
      walk(value.args, `${path}.args`);
      return;
    }
    for (const [key, item] of Object.entries(value)) walk(item, `${path}.${key}`);
  };
  const binding = (value: GenBinding | undefined, path: string) => {
    if (value === undefined) return;
    if (typeof value === "string") {
      const ref = parseRef(value);
      if (ref !== undefined) own.push({ ref, path });
    } else walk(value, path);
  };
  for (const [prop, value] of Object.entries(node.bind)) binding(value, `${at}.bind.${prop}`);
  binding(node.when, `${at}.when`);
  binding(node.loading, `${at}.loading`);
  binding(node.error, `${at}.error`);
  if (node.component === BLOCK) walk(node.props.params, `${at}.props.params`);
  walk(node.at, `${at}.at`);
  for (const [event, handler] of Object.entries(node.on)) {
    if (handler?.params !== undefined) walk(handler.params, `${at}.on.${event}.params`);
  }
  const repeat = node.each === undefined ? undefined : parseRef(node.each.in);
  return repeat === undefined ? { own } : { repeat, own };
}

function checkChildren(
  raw: unknown,
  entry: CatalogComponent,
  catalog: Catalog,
  at: string,
  id: string,
  errors: GenError[],
): readonly string[] | string {
  const rule = entry.children;
  const wantsText = rule === "text" || rule === "text-or-nodes";
  // A component with slots lists what fills them among its children, whatever else it takes.
  const wantsNodes =
    rule === "nodes" ||
    rule === "text-or-nodes" ||
    rule === "node" ||
    (rule === "none" && Object.keys(entry.slots).length > 0);
  if (raw === undefined) return wantsNodes && !wantsText ? [] : rule === "none" ? [] : "";
  if (typeof raw === "string") {
    if (!wantsText) {
      errors.push(
        genError(
          "invalid-children",
          `${at}.children`,
          `${entry.name} takes ${rule === "none" ? "no children" : "child nodes, not text"}.`,
          rule === "none" ? "Leave children out." : "Put the text in a Text node and list its id.",
          id,
        ),
      );
      return [];
    }
    const max = catalog.limits.maxTextLength;
    if (raw.length > max) {
      errors.push(
        genError(
          "too-long",
          `${at}.children`,
          `Text of ${raw.length} characters is more than ${max}.`,
          `Shorten it to ${max}.`,
          id,
        ),
      );
      return raw.slice(0, max);
    }
    return raw;
  }
  if (!Array.isArray(raw)) {
    errors.push(
      genError(
        "invalid-children",
        `${at}.children`,
        "children is a list of ids or text.",
        'Write ["id", …] or a string.',
        id,
      ),
    );
    return wantsText ? "" : [];
  }
  if (!wantsNodes) {
    if (raw.length === 0) return wantsText ? "" : [];
    errors.push(
      genError(
        "invalid-children",
        `${at}.children`,
        `${entry.name} takes ${rule === "none" ? "no children" : "text, not child nodes"}.`,
        rule === "none" ? "Leave children out." : "Write its text as a string.",
        id,
      ),
    );
    return wantsText ? "" : [];
  }
  const ids: string[] = [];
  for (const [index, child] of raw.entries()) {
    if (!isValidId(child)) {
      errors.push(
        genError(
          "invalid-children",
          `${at}.children.${index}`,
          `${JSON.stringify(child)?.slice(0, 70)} is not a node id.`,
          "List node ids.",
          id,
        ),
      );
    } else if (ids.includes(child)) {
      errors.push(
        genError(
          "multiple-parents",
          `${at}.children.${index}`,
          `"${child}" is listed twice.`,
          "List each child once.",
          id,
        ),
      );
    } else if (ids.length >= catalog.limits.maxChildren) {
      errors.push(
        genError(
          "too-many-children",
          `${at}.children`,
          `More than ${catalog.limits.maxChildren} children.`,
          "Group them in nested layouts.",
          id,
        ),
      );
      break;
    } else {
      ids.push(child);
    }
  }
  return ids;
}

const derived = new WeakMap<GenNode, { readonly key: string; readonly node: GenNode }>();

/** What `buildTree` takes away from a node: a repeat it cannot keep, its empty node, a nested form. */
const DROP_EACH = 1;
const DROP_EMPTY = 2;
const DROP_SUBMIT = 4;

/**
 * `node` with these children and slots, less what `drop` says: the same object when nothing
 * changed, or the one made last time for the same change, so a renderer sees no change.
 */
function adjust(
  node: GenNode,
  children: readonly string[] | string,
  slots: Record<string, string[]>,
  drop: number,
): GenNode {
  const same =
    drop === 0 &&
    Object.keys(slots).length === 0 &&
    (typeof children === "string"
      ? node.children === children
      : Array.isArray(node.children) &&
        node.children.length === children.length &&
        children.every((child, index) => node.children[index] === child));
  if (same) return node;
  const key = JSON.stringify([children, slots, drop]);
  const cached = derived.get(node);
  if (cached !== undefined && cached.key === key) return cached.node;
  let next: GenNode = { ...node, children, slots };
  if (drop & DROP_EACH) {
    const { each: _each, ...rest } = next;
    next = rest;
  } else if (drop & DROP_EMPTY && next.each !== undefined) {
    const { empty: _empty, ...each } = next.each;
    next = { ...next, each };
  }
  if (drop & DROP_SUBMIT) {
    const { submit: _submit, ...on } = next.on;
    next = { ...next, on };
  }
  derived.set(node, { key, node: next });
  return next;
}

/** What a node inside the tree can read: the names of the repeats around it, how many there are. */
interface Reach {
  readonly names: readonly string[];
  readonly repeats: number;
  /** Inside a node that submits: a second form would nest in it. */
  readonly inForm: boolean;
}

/** Why `node` cannot repeat where it is, if it cannot; and the reach of its own references. */
function repeatOf(
  node: GenNode,
  reach: Reach,
  isRoot: boolean,
  catalog: Catalog,
): { readonly problem?: GenError; readonly reach: Reach } {
  const each = node.each;
  if (each === undefined) return { reach };
  const at = `nodes.${node.id}.each`;
  const problem = (message: string, hint: string) => ({
    problem: genError("invalid-repeat", at, message, hint, node.id),
    reach,
  });
  if (isRoot) {
    return problem(
      "The root cannot repeat.",
      "Put the repeated node in a Stack and make that the root.",
    );
  }
  if (reach.repeats + 1 > catalog.limits.maxRepeatDepth) {
    return problem(
      `Repeats nest deeper than ${catalog.limits.maxRepeatDepth}.`,
      "Flatten the data, or show the inner lists as text.",
    );
  }
  if (each.as !== undefined && reach.names.includes(each.as)) {
    return problem(
      `"${each.as}" already names a repeat around this one.`,
      "Give each repeat its own name.",
    );
  }
  return {
    reach: {
      ...reach,
      names: each.as === undefined ? reach.names : [...reach.names, each.as],
      repeats: reach.repeats + 1,
    },
  };
}

/** Errors for references that read a repeat's item where there is none, or name one not around. */
function scopeErrors(uses: readonly RefUse[], reach: Reach, nodeId: string): GenError[] {
  const errors: GenError[] = [];
  for (const { ref, path } of uses) {
    if (ref.kind === "relative" && ref.up >= reach.repeats) {
      errors.push(
        genError(
          "invalid-binding",
          path,
          reach.repeats === 0
            ? "A relative reference reads the item of a repeat, and no repeat is around this node."
            : `"${ref.up}" counts ${ref.up + 1} repeats out, and ${reach.repeats} ${reach.repeats === 1 ? "is" : "are"} around this node.`,
          reach.repeats === 0
            ? 'Read data from its root ("/path"), or put the node inside a node with "each".'
            : `0 is the nearest repeat's item${reach.repeats > 1 ? `, ${reach.repeats - 1} the outermost` : ""}.`,
          nodeId,
        ),
      );
    } else if (ref.kind === "named" && !reach.names.includes(ref.name)) {
      errors.push(
        genError(
          "invalid-binding",
          path,
          `No repeat named "${ref.name}" is around this node.`,
          reach.names.length > 0
            ? `Repeats around it: ${reach.names.map((name) => `$${name}`).join(", ")}.`
            : 'Name a repeat with "each": { "in": …, "as": "name" }, or read data from its root.',
          nodeId,
        ),
      );
    }
  }
  return errors;
}

/** Why `child` cannot sit in `parent` (as a child or in its slot), if it cannot. */
function refusal(
  parent: GenNode,
  entry: CatalogComponent,
  child: GenNode,
  catalog: Catalog,
): GenError | undefined {
  const at = `nodes.${parent.id}.children`;
  const childEntry = catalog.components.get(child.component);
  // The application's own component: its slots are the element props it takes, by any name.
  if (catalog.trusted && parent.component === BLOCK && child.slot !== undefined) return undefined;
  const slot =
    child.slot === undefined
      ? undefined
      : hasOwn(entry.slots, child.slot)
        ? entry.slots[child.slot]
        : undefined;
  if (child.slot !== undefined && slot === undefined) {
    return genError(
      "unknown-slot",
      `nodes.${child.id}.slot`,
      `${entry.name} has no slot "${child.slot}".`,
      Object.keys(entry.slots).length > 0
        ? `${entry.name} has: ${Object.keys(entry.slots).join(", ")}.`
        : `${entry.name} has no slots; leave slot out.`,
      child.id,
    );
  }
  if (child.slot !== undefined && slot !== undefined && !slot.has(child.component)) {
    return genError(
      "disallowed-child",
      at,
      `${child.component} cannot fill ${entry.name}'s ${child.slot}.`,
      `It takes: ${list(slot)}.`,
      parent.id,
    );
  }
  if (
    child.slot === undefined &&
    childEntry?.parent !== undefined &&
    childEntry.parent !== parent.component &&
    // A part may nest in a part of its own component that takes it (a tree's item in an item).
    !(
      entry.part !== undefined &&
      entry.component === childEntry.component &&
      entry.accepts.has(child.component)
    )
  ) {
    return genError(
      "disallowed-child",
      at,
      `${child.component} goes directly in ${childEntry.parent}, not in ${parent.component}.`,
      `Move "${child.id}" into a ${childEntry.parent}.`,
      parent.id,
    );
  }
  if (child.slot === undefined && !entry.accepts.has(child.component)) {
    return genError(
      "disallowed-child",
      at,
      `${parent.component} cannot hold ${child.component}.`,
      entry.accepts.size > 0
        ? `${parent.component} holds: ${list(entry.accepts)}.`
        : Object.keys(entry.slots).length > 0
          ? `${parent.component} holds nodes only in its slots: give "${child.id}" "slot": ${Object.keys(
              entry.slots,
            )
              .map((name) => `"${name}"`)
              .join(" or ")}.`
          : `${parent.component} holds no child nodes.`,
      parent.id,
    );
  }
  if (entry.children === "node" && child.each !== undefined) {
    return genError(
      "invalid-repeat",
      `nodes.${child.id}.each`,
      `"${child.id}" is the one child of ${parent.component}: it cannot repeat.`,
      "Leave each out.",
      child.id,
    );
  }
  return undefined;
}

/**
 * The tree reachable from `root`: every edge checked (the child exists, is allowed in its
 * parent, appears once, closes no cycle, is not too deep), bad edges dropped. Repeats are checked
 * where they sit (not the root, not too deeply nested, names not reused), and every reference
 * against the repeats around it; a repeat's empty node is checked as a child of the repeat's
 * parent, since it shows in its place. While `partial`, a child not yet written stays listed so a
 * renderer can hold its place.
 */
export function buildTree(
  nodes: ReadonlyMap<string, GenNode>,
  root: string | undefined,
  catalog: Catalog,
  partial: boolean,
): { readonly nodes: Map<string, GenNode>; readonly errors: GenError[] } {
  const errors: GenError[] = [];
  const out = new Map<string, GenNode>();
  const rootNode = root === undefined ? undefined : nodes.get(root);
  if (root === undefined || rootNode === undefined) {
    if (!partial) {
      errors.push(
        genError(
          "missing-root",
          "root",
          root === undefined ? "The document has no root." : `The root "${root}" is not a node.`,
          "Set root to the id of the outermost node.",
        ),
      );
    }
    return { nodes: out, errors };
  }
  const rootEntry = catalog.components.get(rootNode.component);
  if (rootEntry?.parent !== undefined) {
    errors.push(
      genError(
        "disallowed-child",
        "root",
        `The root is ${rootNode.component}, ${rootEntry.part === undefined ? "a component" : "a part"} that must sit in ${rootEntry.parent}.`,
        "Make the root a component such as Stack or Card.",
        root,
      ),
    );
    return { nodes: out, errors };
  }
  const seen = new Set<string>([root]);
  const onPath = new Set<string>();
  const identities = new Map<string, Map<string, string>>();
  const emptyAlternatives = new Set<string>();

  const dynamic = (node: GenNode): boolean =>
    node.streaming ||
    node.when !== undefined ||
    node.each !== undefined ||
    node.loading !== undefined ||
    node.error !== undefined ||
    emptyAlternatives.has(node.id);

  /** A statically present part may occur only once per identity in its nearest owning root. */
  const duplicatePart = (parent: GenNode, child: GenNode): GenError | undefined => {
    if (partial || dynamic(child)) return undefined;
    const entry = catalog.components.get(child.component);
    if (entry?.part === undefined) return undefined;
    const value = hasOwn(child.bind, "value") ? undefined : child.props.value;
    const identity = partIdentity(entry.component, entry.part, value);
    if (identity === undefined) return undefined;
    for (const id of [...onPath].reverse()) {
      const ancestor = nodes.get(id);
      if (ancestor === undefined) continue;
      const owner = catalog.components.get(ancestor.component);
      if (owner?.component === entry.component && owner.part === undefined) {
        let parts = identities.get(id);
        if (parts === undefined) {
          parts = new Map();
          identities.set(id, parts);
        }
        const first = parts.get(identity);
        if (first === undefined) {
          parts.set(identity, child.id);
          return undefined;
        }
        return genError(
          "invalid-children",
          `nodes.${parent.id}.children`,
          `${child.component} duplicates "${first}" in ${owner.name} "${id}".`,
          partIdentity(entry.component, entry.part) === undefined
            ? `Remove "${child.id}" or give it a distinct value.`
            : `Keep "${first}" and remove "${child.id}".`,
          parent.id,
          // A required part is a minimum. Editors may insert the next title
          // before removing the old one; keep both nodes during that edit.
          catalog.components.get(parent.component)?.requires?.includes(child.component)
            ? "warning"
            : "error",
        );
      }
      // A conditional or repeated branch may produce no part. A dynamic owning root,
      // however, still has its own identities in each instance.
      if (dynamic(ancestor)) return undefined;
    }
    return undefined;
  };

  /** Whether `childId` can be placed under `parent` (exists, no cycle, one parent, not too deep). */
  const placeable = (parent: GenNode, childId: string, depth: number): GenNode | undefined => {
    const at = `nodes.${parent.id}.children`;
    const child = nodes.get(childId);
    if (child === undefined) {
      if (!partial) {
        errors.push(
          genError(
            "dangling-child",
            at,
            `"${childId}" is not a node.`,
            `Add a node with id "${childId}", or remove it from children.`,
            parent.id,
          ),
        );
      }
      return undefined;
    }
    if (onPath.has(childId)) {
      errors.push(
        genError(
          "cycle",
          at,
          `"${childId}" contains "${parent.id}": a cycle.`,
          `Remove "${childId}" from the children of "${parent.id}".`,
          parent.id,
        ),
      );
      return undefined;
    }
    if (seen.has(childId)) {
      errors.push(
        genError(
          "multiple-parents",
          at,
          `"${childId}" already has a parent.`,
          "A node sits in one place; give the copy a new id.",
          parent.id,
        ),
      );
      return undefined;
    }
    if (depth + 1 > catalog.limits.maxDepth) {
      errors.push(
        genError(
          "too-deep",
          at,
          `Nesting deeper than ${catalog.limits.maxDepth}.`,
          "Flatten the layout.",
          parent.id,
        ),
      );
      return undefined;
    }
    return child;
  };

  const visit = (node: GenNode, depth: number, reach: Reach, dropEmpty: boolean): void => {
    onPath.add(node.id);
    const entry = catalog.components.get(node.component);
    let drop = dropEmpty ? DROP_EMPTY : 0;
    const repeat = repeatOf(node, reach, node.id === root, catalog);
    const uses = refsOfNode(node);
    if (repeat.problem !== undefined) {
      errors.push(repeat.problem);
      drop |= DROP_EACH;
    } else if (uses.repeat !== undefined) {
      errors.push(
        ...scopeErrors([{ ref: uses.repeat, path: `nodes.${node.id}.each.in` }], reach, node.id),
      );
    }
    const own = repeat.reach;
    errors.push(...scopeErrors(uses.own, own, node.id));
    let inForm = reach.inForm;
    // A view's field answers Enter: that is no form.
    if (node.on.submit !== undefined && !(catalog.trusted && entry?.kind === "control")) {
      if (reach.inForm) {
        errors.push(
          genError(
            "invalid-event",
            `nodes.${node.id}.on.submit`,
            "This node is inside another node that submits: a form cannot hold a form.",
            "Submit from the outer node only.",
            node.id,
          ),
        );
        drop |= DROP_SUBMIT;
      } else inForm = true;
    }
    const inner: Reach = { ...own, inForm };
    if (typeof node.children === "string" || entry === undefined) {
      out.set(node.id, adjust(node, node.children, {}, drop));
      onPath.delete(node.id);
      return;
    }
    out.set(node.id, node);
    const kept: string[] = [];
    const slots: Record<string, string[]> = {};
    const visits: { node: GenNode; reach: Reach; dropEmpty: boolean }[] = [];
    // A child still being written is judged against its parent once it is whole.
    const place = (child: GenNode): GenNode =>
      catalog.layout && !child.streaming
        ? placeLayout(flowOf(entry.flow, node.props).flow, child, errors)
        : child;
    for (const childId of node.children) {
      const child = placeable(node, childId, depth);
      if (child === undefined) {
        if (partial && !nodes.has(childId)) kept.push(childId);
        continue;
      }
      const refused =
        refusal(node, entry, child, catalog) ??
        (entry.children === "node" && child.slot === undefined && kept.length > 0
          ? genError(
              "invalid-children",
              `nodes.${node.id}.children`,
              `${node.component} holds exactly one child node.`,
              `Keep "${kept[0]}" and remove "${childId}".`,
              node.id,
            )
          : undefined) ??
        duplicatePart(node, child);
      if (refused?.severity === "warning") errors.push(refused);
      else if (refused !== undefined) {
        // A child still being written may yet say which slot it fills: it holds its place.
        if (partial && child.streaming) kept.push(childId);
        else errors.push(refused);
        continue;
      }
      if (child.slot !== undefined) slots[child.slot] = [...(slots[child.slot] ?? []), childId];
      else kept.push(childId);
      seen.add(childId);
      // A repeat's empty node shows in the repeat's place: it is checked as a child of this node.
      let childDropsEmpty = false;
      const emptyId = child.each?.empty;
      if (emptyId !== undefined && repeatOf(child, inner, false, catalog).problem === undefined) {
        const empty = placeable(node, emptyId, depth);
        const problem =
          empty === undefined
            ? undefined
            : empty.slot !== child.slot
              ? genError(
                  "invalid-repeat",
                  `nodes.${child.id}.each.empty`,
                  `"${emptyId}" shows in the place of "${child.id}", so it fills the same slot.`,
                  child.slot === undefined
                    ? "Leave its slot out."
                    : `Give it "slot": "${child.slot}".`,
                  child.id,
                )
              : refusal(node, entry, empty, catalog);
        if (empty === undefined) {
          childDropsEmpty = !(partial && !nodes.has(emptyId));
        } else if (problem !== undefined) {
          if (!(partial && empty.streaming)) errors.push(problem);
          childDropsEmpty = true;
        } else {
          seen.add(emptyId);
          emptyAlternatives.add(emptyId);
          visits.push({ node: place(child), reach: inner, dropEmpty: false });
          visits.push({ node: place(empty), reach: inner, dropEmpty: false });
          continue;
        }
      }
      visits.push({ node: place(child), reach: inner, dropEmpty: childDropsEmpty });
    }
    if (!partial && entry.children === "node" && kept.length === 0) {
      errors.push(
        genError(
          "invalid-children",
          `nodes.${node.id}.children`,
          `${node.component} holds exactly one child node; it has none.`,
          `List the id of one ${list(entry.accepts)}.`,
          node.id,
        ),
      );
    }
    for (const required of partial ? [] : (entry.requires ?? [])) {
      if (!kept.some((id) => nodes.get(id)?.component === required)) {
        errors.push(
          genError(
            "invalid-children",
            `nodes.${node.id}.children`,
            `${node.component} needs a ${required}: it is what names it.`,
            `Add a ${required} node and list its id first.`,
            node.id,
          ),
        );
      }
    }
    out.set(node.id, adjust(node, kept, slots, drop));
    for (const next of visits) visit(next.node, depth + 1, next.reach, next.dropEmpty);
    onPath.delete(node.id);
  };
  const placedRoot =
    catalog.layout && !rootNode.streaming ? placeLayout("block", rootNode, errors) : rootNode;
  visit(placedRoot, 1, { names: [], repeats: 0, inForm: false }, false);

  if (!partial) {
    for (const id of nodes.keys()) {
      if (!seen.has(id)) {
        errors.push(
          genError(
            "unreachable",
            `nodes.${id}`,
            `"${id}" is in no node's children.`,
            "List it in a parent's children, or leave it out.",
            id,
            "warning",
          ),
        );
      }
    }
  }
  return { nodes: out, errors };
}

/** `data` checked: an object of JSON, safe keys only, within the size limit. */
export function validateData(
  raw: unknown,
  catalog: Catalog,
  path = "data",
): { data: JsonObject; errors: GenError[] } {
  const errors: GenError[] = [];
  if (raw === undefined) return { data: {}, errors };
  const copied = sanitizeJson(raw, path, errors, catalog.limits.maxStringLength);
  if (!isPlainObject(copied)) {
    errors.push(genError("invalid-data", path, "data is an object.", "Write { … }."));
    return { data: {}, errors };
  }
  if (JSON.stringify(copied).length > catalog.limits.maxDataChars) {
    errors.push(
      genError(
        "invalid-data",
        path,
        `data is larger than ${catalog.limits.maxDataChars} characters.`,
        "Keep only what the interface shows.",
      ),
    );
    return { data: {}, errors };
  }
  return { data: copied as JsonObject, errors };
}

export interface ValidationResult {
  /** No errors (warnings aside). */
  readonly ok: boolean;
  /** The repaired tree; in strict mode only when `ok`. */
  readonly tree: GenTree | undefined;
  readonly errors: readonly GenError[];
}

export interface ValidateOptions {
  /** `strict`: any error rejects the document. `tolerant` (default): drop what is wrong, keep the rest. */
  readonly mode?: "strict" | "tolerant";
}

/** What a document's own fields say: its version (and so how strict to be) and its locale. */
export interface DocumentHeader {
  /** The minor version it declared; this package's when it declared none it could read. */
  readonly minor: number;
  /** A newer minor version than this package's: fields it does not know are warnings. */
  readonly lenient: boolean;
  /** Another major version: nothing in it can be trusted to mean what this package reads. */
  readonly unsupported: boolean;
  readonly locale?: string;
}

/**
 * A document's version, locale and fields, read. A major version other than this package's is an
 * `unsupported-version` error; a newer minor makes unknown fields warnings; a malformed version is
 * an error, and the document is read as this package's version.
 */
export function readHeader(input: Record<string, unknown>, errors: GenError[]): DocumentHeader {
  const version = parseVersion(input.version);
  let minor = GENUI_MINOR_VERSION;
  let unsupported = false;
  if (version === undefined) {
    errors.push(
      genError(
        "invalid-document",
        "version",
        `${JSON.stringify(input.version)?.slice(0, 20) ?? "No version"} is not a version.`,
        `Write "version": "${GENUI_VERSION}.${GENUI_MINOR_VERSION}".`,
      ),
    );
  } else if (version.major !== GENUI_VERSION) {
    errors.push(
      genError(
        "unsupported-version",
        "version",
        `This reader reads version ${GENUI_VERSION} documents, and this one is version ${version.major}.`,
        `Write a version ${GENUI_VERSION} document: "version": "${GENUI_VERSION}.${GENUI_MINOR_VERSION}".`,
      ),
    );
    unsupported = true;
  } else {
    minor = version.minor;
  }
  const lenient = minor > GENUI_MINOR_VERSION;
  for (const key of Object.keys(input)) {
    if (!(DOCUMENT_FIELDS as readonly string[]).includes(key)) {
      errors.push(
        genError(
          lenient ? "unknown-field" : "invalid-document",
          key.slice(0, 40),
          `"${key.slice(0, 40)}" is not a field of a document.`,
          lenient
            ? "A newer version's field: ignored here."
            : `A document has ${DOCUMENT_FIELDS.join(", ")}.`,
          undefined,
          lenient ? "warning" : "error",
        ),
      );
    }
  }
  let locale: string | undefined;
  if (input.locale !== undefined) {
    locale = canonicalLocale(input.locale);
    if (locale === undefined) {
      errors.push(
        genError(
          "invalid-document",
          "locale",
          `${JSON.stringify(input.locale)?.slice(0, 40)} is not a language tag.`,
          'Give a BCP 47 tag, such as "en", "de-CH" or "zh-Hans", or leave locale out.',
        ),
      );
    }
  }
  return { minor, lenient, unsupported, ...(locale === undefined ? {} : { locale }) };
}

/** A whole document, validated against `catalog`. Never throws, whatever `input` is. */
export function validateDocument(
  input: unknown,
  catalog: Catalog,
  options: ValidateOptions = {},
): ValidationResult {
  const errors: GenError[] = [];
  const strict = options.mode === "strict";
  const reject = (): ValidationResult => ({ ok: false, tree: undefined, errors });
  if (!isPlainObject(input)) {
    errors.push(
      genError(
        "invalid-document",
        "",
        "A document is an object.",
        "Write { version, root, nodes, data }.",
      ),
    );
    return reject();
  }
  const header = readHeader(input, errors);
  if (header.unsupported) return reject();
  const lenient = header.lenient;
  let rawNodes: unknown[] = [];
  if (!Array.isArray(input.nodes)) {
    errors.push(
      genError(
        "invalid-document",
        "nodes",
        "nodes is a list.",
        "Write nodes: [ { id, component, … } ].",
      ),
    );
  } else {
    rawNodes = input.nodes;
  }
  if (rawNodes.length > catalog.limits.maxNodes) {
    errors.push(
      genError(
        "too-many-nodes",
        "nodes",
        `${rawNodes.length} nodes is more than ${catalog.limits.maxNodes}.`,
        "Show less at once.",
      ),
    );
    if (strict) return reject();
    rawNodes = rawNodes.slice(0, catalog.limits.maxNodes);
  }
  const nodes = new Map<string, GenNode>();
  rawNodes.forEach((raw, index) => {
    const result = validateNode(raw, catalog, `nodes.${index}`, { lenient });
    errors.push(...result.errors);
    if (result.node === undefined) return;
    if (nodes.has(result.node.id)) {
      errors.push(
        genError(
          "duplicate-id",
          `nodes.${index}.id`,
          `"${result.node.id}" is used twice.`,
          "Give every node its own id.",
          result.node.id,
        ),
      );
      return;
    }
    nodes.set(result.node.id, result.node);
  });
  const { data, errors: dataErrors } = validateData(input.data, catalog);
  errors.push(...dataErrors);
  const root = isValidId(input.root) ? input.root : undefined;
  if (input.root !== undefined && root === undefined) {
    errors.push(
      genError(
        "invalid-id",
        "root",
        "root is a node id.",
        "Set root to the id of the outermost node.",
      ),
    );
  }
  const tree = buildTree(nodes, root, catalog, false);
  errors.push(...tree.errors);
  const ok = !errors.some((error) => error.severity === "error");
  if (strict && !ok) return reject();
  return {
    ok,
    tree: {
      root,
      nodes: tree.nodes,
      data,
      status: "complete",
      errors,
      ...(header.locale === undefined ? {} : { locale: header.locale }),
      minor: header.minor,
    },
    errors,
  };
}
