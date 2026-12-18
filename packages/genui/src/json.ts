/*
 * JSON from an untrusted writer: copied, never trusted in place. Objects are rebuilt with
 * `defineProperty` and without the keys that reach a prototype, so nothing a model writes can
 * change `Object.prototype` however it is later spread or assigned. Paths are JSON Pointers.
 */

import { type GenError, genError, type JsonObject, type JsonValue, UNSAFE_KEYS } from "./format";

const MAX_DEPTH = 32;
const MAX_SEGMENTS = 16;

export function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Sets an own, enumerable property, whatever its name: `__proto__` included. */
export function defineOwn(target: object, key: string, value: unknown): void {
  Object.defineProperty(target, key, {
    value,
    enumerable: true,
    writable: true,
    configurable: true,
  });
}

export function hasOwn(target: object, key: string): boolean {
  return Object.hasOwn(target, key);
}

/**
 * `value` as JSON, copied, with every unsafe key and every string past `maxString` reported and
 * left out; `undefined` when it is no JSON at all (a function, a cycle, too deep).
 */
export function sanitizeJson(
  value: unknown,
  path: string,
  errors: GenError[],
  maxString: number,
  depth = 0,
): JsonValue | undefined {
  if (value === null || typeof value === "boolean") return value;
  if (typeof value === "number") {
    if (Number.isFinite(value)) return value;
    errors.push(
      genError("invalid-data", path, "A number must be finite.", "Write a finite number."),
    );
    return undefined;
  }
  if (typeof value === "string") {
    if (value.length <= maxString) return value;
    errors.push(
      genError(
        "too-long",
        path,
        `A string of ${value.length} characters is longer than ${maxString}.`,
        `Keep strings under ${maxString} characters.`,
      ),
    );
    return undefined;
  }
  if (depth >= MAX_DEPTH) {
    errors.push(
      genError("too-deep", path, `Values nest deeper than ${MAX_DEPTH}.`, "Flatten the value."),
    );
    return undefined;
  }
  if (Array.isArray(value)) {
    const out: JsonValue[] = [];
    value.forEach((item, index) => {
      const copied = sanitizeJson(item, `${path}.${index}`, errors, maxString, depth + 1);
      if (copied !== undefined) out.push(copied);
    });
    return out;
  }
  if (isPlainObject(value)) {
    const out: JsonObject = {};
    for (const key of Object.keys(value)) {
      if (UNSAFE_KEYS.has(key)) {
        errors.push(
          genError(
            "unsafe-key",
            `${path}.${key}`,
            `The key "${key}" is not allowed.`,
            "Rename the key; `__proto__`, `constructor` and `prototype` are reserved.",
          ),
        );
        continue;
      }
      const copied = sanitizeJson(value[key], `${path}.${key}`, errors, maxString, depth + 1);
      if (copied !== undefined) defineOwn(out, key, copied);
    }
    return out;
  }
  errors.push(genError("invalid-data", path, "Only JSON values are allowed.", "Write JSON."));
  return undefined;
}

/**
 * The segments of a JSON Pointer (`/form/email` → `["form", "email"]`), or `undefined` for one
 * that is malformed, too long, or goes through `__proto__`, `constructor` or `prototype`.
 */
export function parsePointer(pointer: unknown): string[] | undefined {
  if (typeof pointer !== "string" || !pointer.startsWith("/") || pointer.length > 512) {
    return undefined;
  }
  const segments = pointer
    .slice(1)
    .split("/")
    .map((segment) => segment.replace(/~1/g, "/").replace(/~0/g, "~"));
  if (segments.length > MAX_SEGMENTS) return undefined;
  for (const segment of segments) if (segment === "" || UNSAFE_KEYS.has(segment)) return undefined;
  return segments;
}

/** The value at `segments`, through own properties only. */
export function getAt(
  root: JsonValue | undefined,
  segments: readonly string[],
): JsonValue | undefined {
  let current: JsonValue | undefined = root;
  for (const segment of segments) {
    if (Array.isArray(current)) {
      if (!/^\d+$/.test(segment)) return undefined;
      current = current[Number(segment)];
    } else if (isPlainObject(current) && hasOwn(current, segment)) {
      current = current[segment];
    } else {
      return undefined;
    }
  }
  return current;
}

/**
 * `root` with `value` at `segments`, copied along the path only: everything beside it keeps its
 * identity. Missing objects on the way are created; `undefined` removes the key.
 */
export function setAt(
  root: JsonObject,
  segments: readonly string[],
  value: JsonValue | undefined,
): JsonObject {
  const write = (node: JsonValue | undefined, index: number): JsonValue | undefined => {
    const segment = segments[index];
    if (segment === undefined) return value;
    if (Array.isArray(node) && /^(\d+|-)$/.test(segment)) {
      const at = segment === "-" ? node.length : Number(segment);
      if (at > node.length) return node;
      const copy = node.slice();
      const next = write(copy[at], index + 1);
      if (next === undefined) copy.splice(at, 1);
      else copy[at] = next;
      return copy;
    }
    const base: JsonObject = isPlainObject(node) ? node : {};
    const copy: JsonObject = {};
    for (const key of Object.keys(base)) defineOwn(copy, key, base[key]);
    const next = write(hasOwn(base, segment) ? base[segment] : undefined, index + 1);
    if (next === undefined) delete copy[segment];
    else defineOwn(copy, segment, next);
    return copy;
  };
  const result = write(root, 0);
  return isPlainObject(result) ? (result as JsonObject) : {};
}

/** Structural equality of two JSON values. */
export function jsonEqual(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (Array.isArray(a)) {
    return Array.isArray(b) && a.length === b.length && a.every((item, i) => jsonEqual(item, b[i]));
  }
  if (isPlainObject(a) && isPlainObject(b)) {
    const keys = Object.keys(a);
    return (
      keys.length === Object.keys(b).length &&
      keys.every((key) => hasOwn(b, key) && jsonEqual(a[key], b[key]))
    );
  }
  return false;
}
