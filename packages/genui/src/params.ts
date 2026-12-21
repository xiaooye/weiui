/*
 * The parameters of a host's actions are described in a subset of JSON Schema (draft 2020-12),
 * the same object handed to the model, and checked here before a handler ever sees them. Only the
 * keywords below are read; a schema that uses another is refused when the catalog is created, so
 * nothing is silently left unchecked.
 */

import { type GenError, genError, type JsonValue, UNSAFE_KEYS } from "./format";
import { hasOwn, isPlainObject } from "./json";

export interface ParamsSchema {
  readonly type?: "string" | "number" | "integer" | "boolean" | "object" | "array" | "null";
  readonly description?: string;
  readonly title?: string;
  readonly enum?: readonly JsonValue[];
  readonly const?: JsonValue;
  readonly properties?: Readonly<Record<string, ParamsSchema>>;
  readonly required?: readonly string[];
  /** As JSON Schema: absent means any other property is allowed. Give `false` to refuse them. */
  readonly additionalProperties?: boolean;
  readonly items?: ParamsSchema;
  readonly minItems?: number;
  readonly maxItems?: number;
  readonly minLength?: number;
  readonly maxLength?: number;
  readonly pattern?: string;
  readonly minimum?: number;
  readonly maximum?: number;
}

const KEYWORDS = new Set([
  "type",
  "description",
  "title",
  "enum",
  "const",
  "properties",
  "required",
  "additionalProperties",
  "items",
  "minItems",
  "maxItems",
  "minLength",
  "maxLength",
  "pattern",
  "minimum",
  "maximum",
]);

/** Throws when `schema` uses a keyword this checker does not read. */
export function assertParamsSchema(schema: ParamsSchema, where: string): void {
  if (!isPlainObject(schema as unknown)) throw new Error(`${where}: a schema must be an object`);
  for (const key of Object.keys(schema)) {
    if (!KEYWORDS.has(key)) {
      throw new Error(`${where}: the keyword "${key}" is not supported in action parameters`);
    }
  }
  if (schema.pattern !== undefined) new RegExp(schema.pattern, "u");
  for (const [name, property] of Object.entries(schema.properties ?? {})) {
    if (UNSAFE_KEYS.has(name)) throw new Error(`${where}: the property "${name}" is reserved`);
    assertParamsSchema(property, `${where}.properties.${name}`);
  }
  if (schema.items !== undefined) assertParamsSchema(schema.items, `${where}.items`);
}

function typeOf(value: JsonValue): string {
  if (value === null) return "null";
  if (Array.isArray(value)) return "array";
  return typeof value;
}

const describe = (schema: ParamsSchema) =>
  schema.enum !== undefined
    ? `one of ${schema.enum.map((item) => JSON.stringify(item)).join(", ")}`
    : (schema.type ?? "a JSON value");

/** The ways `value` fails `schema`; empty when it passes. */
export function checkParams(
  value: JsonValue | undefined,
  schema: ParamsSchema,
  path: string,
  nodeId?: string,
): GenError[] {
  const errors: GenError[] = [];
  const fail = (message: string, hint: string, at = path) =>
    errors.push(genError("invalid-params", at, message, hint, nodeId));
  if (value === undefined) {
    fail("A value is missing.", `Give ${describe(schema)}.`);
    return errors;
  }
  const actual = typeOf(value);
  if (schema.type !== undefined) {
    const matches =
      schema.type === actual ||
      (schema.type === "integer" && typeof value === "number" && Number.isInteger(value));
    if (!matches) {
      fail(`Expected ${schema.type}, got ${actual}.`, `Give ${describe(schema)}.`);
      return errors;
    }
  }
  if (schema.const !== undefined && JSON.stringify(schema.const) !== JSON.stringify(value)) {
    fail(`Expected ${JSON.stringify(schema.const)}.`, `Give ${JSON.stringify(schema.const)}.`);
  }
  if (
    schema.enum !== undefined &&
    !schema.enum.some((item) => JSON.stringify(item) === JSON.stringify(value))
  ) {
    fail(`${JSON.stringify(value)} is not allowed.`, `Give ${describe(schema)}.`);
  }
  if (typeof value === "string") {
    if (schema.minLength !== undefined && value.length < schema.minLength) {
      fail(`Shorter than ${schema.minLength}.`, `Give at least ${schema.minLength} characters.`);
    }
    if (schema.maxLength !== undefined && value.length > schema.maxLength) {
      fail(`Longer than ${schema.maxLength}.`, `Give at most ${schema.maxLength} characters.`);
    }
    if (schema.pattern !== undefined && !new RegExp(schema.pattern, "u").test(value)) {
      fail(`Does not match ${schema.pattern}.`, `Give a string matching ${schema.pattern}.`);
    }
  }
  if (typeof value === "number") {
    if (schema.minimum !== undefined && value < schema.minimum) {
      fail(`Below ${schema.minimum}.`, `Give a number from ${schema.minimum}.`);
    }
    if (schema.maximum !== undefined && value > schema.maximum) {
      fail(`Above ${schema.maximum}.`, `Give a number up to ${schema.maximum}.`);
    }
  }
  if (Array.isArray(value)) {
    if (schema.minItems !== undefined && value.length < schema.minItems) {
      fail(`Fewer than ${schema.minItems} items.`, `Give at least ${schema.minItems}.`);
    }
    if (schema.maxItems !== undefined && value.length > schema.maxItems) {
      fail(`More than ${schema.maxItems} items.`, `Give at most ${schema.maxItems}.`);
    }
    if (schema.items !== undefined) {
      const items = schema.items;
      value.forEach((item, index) => {
        errors.push(...checkParams(item, items, `${path}.${index}`, nodeId));
      });
    }
  }
  if (isPlainObject(value)) {
    const object = value as Record<string, JsonValue>;
    for (const name of schema.required ?? []) {
      if (!hasOwn(object, name)) {
        fail(`"${name}" is missing.`, `Give "${name}".`, `${path}.${name}`);
      }
    }
    for (const key of Object.keys(object)) {
      if (UNSAFE_KEYS.has(key)) {
        errors.push(
          genError(
            "unsafe-key",
            `${path}.${key}`,
            `The key "${key}" is not allowed.`,
            "Rename it.",
            nodeId,
          ),
        );
        continue;
      }
      const property = schema.properties?.[key];
      if (property !== undefined && hasOwn(schema.properties ?? {}, key)) {
        errors.push(...checkParams(object[key], property, `${path}.${key}`, nodeId));
      } else if (schema.additionalProperties === false) {
        const known = Object.keys(schema.properties ?? {});
        fail(
          `"${key}" is not a parameter.`,
          known.length > 0 ? `Use only ${known.join(", ")}.` : "Give no parameters.",
          `${path}.${key}`,
        );
      }
    }
  }
  return errors;
}
