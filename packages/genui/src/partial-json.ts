/*
 * An incremental JSON reader for text that is still arriving. It keeps one value tree and grows it
 * as characters come, so a chunk costs its own length, not the document's. What it shows of a
 * value still being written: a string as far as it has come (its container and key are reported,
 * so a caller can tell it may grow); a number, `true`, `false` or `null` only once complete; a key
 * only once its closing quote is read. Objects are built with `defineProperty`, so a key named
 * `__proto__` is an own property and never a prototype. It never throws: a syntax error stops it
 * and is reported in `error`.
 */

import { defineOwn } from "./json";

type Frame =
  | {
      readonly kind: "object";
      readonly value: Record<string, unknown>;
      key: string | undefined;
      expect: "key" | "colon" | "value" | "comma";
    }
  | { readonly kind: "array"; readonly value: unknown[]; expect: "value" | "comma" };

type Token =
  | {
      kind: "string";
      text: string;
      key: boolean;
      /** Where a value string sits: its container and key or index; none for a key or the root. */
      slot: { readonly container: object; readonly key: string | number } | undefined;
      escape: string | undefined;
    }
  | { kind: "number" | "literal"; text: string };

const MAX_NESTING = 64;
const ESCAPES: Readonly<Record<string, string>> = {
  '"': '"',
  "\\": "\\",
  "/": "/",
  b: "\b",
  f: "\f",
  n: "\n",
  r: "\r",
  t: "\t",
};

export interface OpenString {
  readonly container: object;
  readonly key: string | number;
}

export class PartialJson {
  /** The value read so far: `undefined` until its first character. */
  root: unknown = undefined;
  /** Whether a whole top-level value has been read; anything after it is ignored. */
  done = false;
  error: string | undefined;
  private readonly stack: Frame[] = [];
  private token: Token | undefined;
  private readonly versions = new WeakMap<object, number>();

  /** A counter that changes whenever anything inside `value` does. */
  version(value: object): number {
    return this.versions.get(value) ?? 0;
  }

  /** Whether `value` is an object or array still open: more may come into it. */
  isOpen(value: unknown): boolean {
    return this.stack.some((frame) => frame.value === value);
  }

  /** The string value being written, if one is: it may still grow. */
  openString(): OpenString | undefined {
    const token = this.token;
    return token?.kind === "string" && !token.key ? token.slot : undefined;
  }

  push(chunk: string): void {
    for (let i = 0; i < chunk.length && this.error === undefined && !this.done; i++) {
      this.read(chunk[i] as string);
    }
    const token = this.token;
    if (token?.kind === "string" && !token.key && token.slot !== undefined) {
      this.place(token.slot.container, token.slot.key, token.text);
    }
  }

  /** The text is over: a number or literal at the very end is complete now. */
  end(): void {
    const token = this.token;
    if (token !== undefined && token.kind !== "string") {
      this.token = undefined;
      this.finishScalar(token);
    }
  }

  private fail(message: string): void {
    this.error = message;
    this.token = undefined;
  }

  private bump(): void {
    for (const frame of this.stack) this.versions.set(frame.value, this.version(frame.value) + 1);
  }

  private place(container: object, key: string | number, value: unknown): void {
    if (Array.isArray(container)) container[key as number] = value;
    else defineOwn(container, key as string, value);
    this.bump();
  }

  /** Where the next value goes, claiming it; `undefined` (and an error) when no value may come. */
  private claim(): { container: object; key: string | number } | "root" | undefined {
    const top = this.stack[this.stack.length - 1];
    if (top === undefined) {
      if (this.root !== undefined) return undefined;
      return "root";
    }
    if (top.kind === "object") {
      if (top.expect !== "value" || top.key === undefined) {
        this.fail("a value where a key was expected");
        return undefined;
      }
      top.expect = "comma";
      return { container: top.value, key: top.key };
    }
    if (top.expect !== "value") {
      this.fail("a value where a comma was expected");
      return undefined;
    }
    top.expect = "comma";
    return { container: top.value, key: top.value.length };
  }

  private put(value: unknown): void {
    const slot = this.claim();
    if (slot === undefined) return;
    if (slot === "root") {
      this.root = value;
      if (typeof value !== "object" || value === null) this.done = true;
      return;
    }
    this.place(slot.container, slot.key, value);
  }

  private open(value: Record<string, unknown> | unknown[]): void {
    if (this.stack.length >= MAX_NESTING) {
      this.fail(`nested deeper than ${MAX_NESTING}`);
      return;
    }
    this.put(value);
    if (this.error !== undefined) return;
    this.stack.push(
      Array.isArray(value)
        ? { kind: "array", value, expect: "value" }
        : { kind: "object", value, key: undefined, expect: "key" },
    );
    this.bump();
  }

  private close(kind: "object" | "array"): void {
    const top = this.stack[this.stack.length - 1];
    if (top === undefined || top.kind !== kind) {
      this.fail(`an unexpected ${kind === "object" ? "}" : "]"}`);
      return;
    }
    if (
      top.kind === "object" &&
      (top.expect === "colon" || (top.expect === "value" && top.key !== undefined))
    ) {
      this.fail("an object closed after a key");
      return;
    }
    this.bump();
    this.stack.pop();
    if (this.stack.length === 0) this.done = true;
  }

  private finishScalar(token: { kind: "number" | "literal"; text: string }): void {
    if (token.kind === "number") {
      const value = Number(token.text);
      if (!/^-?(0|[1-9]\d*)(\.\d+)?([eE][+-]?\d+)?$/.test(token.text) || !Number.isFinite(value)) {
        this.fail(`"${token.text}" is not a number`);
        return;
      }
      this.put(value);
      return;
    }
    const literals: Record<string, unknown> = { true: true, false: false, null: null };
    if (!(token.text in literals)) {
      this.fail(`"${token.text}" is not a value`);
      return;
    }
    this.put(literals[token.text]);
  }

  private read(char: string): void {
    const token = this.token;
    if (token?.kind === "string") {
      this.readString(token, char);
      return;
    }
    if (token !== undefined) {
      const continues = token.kind === "number" ? /[0-9+\-.eE]/.test(char) : /[a-z]/.test(char);
      if (continues) {
        token.text += char;
        if (token.kind === "literal" && token.text.length > 5) this.fail("an unknown word");
        return;
      }
      this.token = undefined;
      this.finishScalar(token);
      if (this.error !== undefined || this.done) return;
    }
    if (char === " " || char === "\n" || char === "\r" || char === "\t") return;
    const top = this.stack[this.stack.length - 1];
    if (top === undefined && this.root === undefined && char !== "{" && char !== "[") {
      // Before the document starts: prose or a code fence a model wrote first.
      return;
    }
    switch (char) {
      case "{":
        this.open({});
        return;
      case "[":
        this.open([]);
        return;
      case "}":
        this.close("object");
        return;
      case "]":
        this.close("array");
        return;
      case ":":
        if (top?.kind === "object" && top.expect === "colon") top.expect = "value";
        else this.fail("an unexpected :");
        return;
      case ",":
        if (top?.expect === "comma") {
          if (top.kind === "object") {
            top.expect = "key";
            top.key = undefined;
          } else top.expect = "value";
        } else this.fail("an unexpected ,");
        return;
      case '"': {
        if (top?.kind === "object" && top.expect === "key") {
          this.token = { kind: "string", text: "", key: true, slot: undefined, escape: undefined };
          return;
        }
        const slot = this.claim();
        if (slot === undefined) return;
        if (slot === "root") {
          this.root = "";
          this.token = { kind: "string", text: "", key: false, slot: undefined, escape: undefined };
          return;
        }
        this.place(slot.container, slot.key, "");
        this.token = { kind: "string", text: "", key: false, slot, escape: undefined };
        return;
      }
      default:
        if (/[-0-9]/.test(char)) this.token = { kind: "number", text: char };
        else if (/[tfn]/.test(char)) this.token = { kind: "literal", text: char };
        else this.fail(`an unexpected "${char}"`);
    }
  }

  private readString(token: Extract<Token, { kind: "string" }>, char: string): void {
    if (token.escape !== undefined) {
      if (token.escape === "") {
        if (char === "u") {
          token.escape = "u";
          return;
        }
        const mapped = ESCAPES[char];
        if (mapped === undefined) {
          this.fail(`an unknown escape \\${char}`);
          return;
        }
        token.text += mapped;
        token.escape = undefined;
        return;
      }
      if (!/[0-9a-fA-F]/.test(char)) {
        this.fail("a malformed \\u escape");
        return;
      }
      token.escape += char;
      if (token.escape.length === 5) {
        token.text += String.fromCharCode(Number.parseInt(token.escape.slice(1), 16));
        token.escape = undefined;
      }
      return;
    }
    if (char === "\\") {
      token.escape = "";
      return;
    }
    if (char !== '"') {
      token.text += char;
      return;
    }
    this.token = undefined;
    if (token.key) {
      const top = this.stack[this.stack.length - 1];
      if (top?.kind === "object") {
        top.key = token.text;
        top.expect = "colon";
      }
      return;
    }
    if (token.slot === undefined) {
      this.root = token.text;
      this.done = true;
      return;
    }
    this.place(token.slot.container, token.slot.key, token.text);
  }
}

/** Parses `text` as far as it goes. */
export function parsePartialJson(text: string): PartialJson {
  const parser = new PartialJson();
  parser.push(text);
  return parser;
}
