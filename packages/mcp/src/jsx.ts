/**
 * A small, forgiving JSX reader for the usage rules: it finds elements, their attributes and how
 * they nest, in a snippet that may be a fragment, may lack its imports and need not compile. It
 * does not evaluate anything and gives up quietly on what it cannot read (the rules then say
 * nothing, never something wrong).
 */

import type { UsageSyntax } from "./usage-source.js";
export interface JsxAttribute {
  readonly name: string;
  /** `string` for `a="x"`, `expression` for `a={x}`, `none` for a bare `a`. */
  readonly kind: "string" | "expression" | "none";
  /** The text between the quotes or the braces. */
  readonly value: string;
  /** 1-based line of the attribute name. */
  readonly line: number;
}

export type JsxChild =
  | { readonly kind: "element"; readonly element: JsxElement }
  | { readonly kind: "text"; readonly text: string }
  | { readonly kind: "expression"; readonly text: string };

export interface JsxElement {
  /** `Dialog`, `Dialog.Title`, `div`; `""` for a fragment. */
  readonly tag: string;
  readonly attributes: JsxAttribute[];
  /** Whether it has a `{...spread}` attribute: any prop might come from there. */
  hasSpread: boolean;
  readonly children: JsxChild[];
  readonly parent: JsxElement | undefined;
  /** 1-based line of its `<`. */
  readonly line: number;
}

export interface JsxImport {
  /** The local name. */
  readonly local: string;
  /** The exported name. */
  readonly imported: string;
  readonly source: string;
}

export interface JsxFile {
  syntax?: UsageSyntax;
  /** Source constructs whose runtime values cannot be known statically. */
  limitations?: Array<{ line: number; message: string }>;
  readonly elements: JsxElement[];
  readonly imports: JsxImport[];
}

const IDENT_START = /[A-Za-z_$]/;
const IDENT = /[\w$.:-]/;

/** The `import { A, B as C } from "x"` specifiers of a snippet. */
export function readImports(code: string): JsxImport[] {
  const imports: JsxImport[] = [];
  for (const match of code.matchAll(
    /import\s+(?:type\s+)?(?:[\w$]+\s*,\s*)?\{([^}]*)\}\s*from\s*["']([^"']+)["']/g,
  )) {
    for (const part of (match[1] ?? "").split(",")) {
      const [imported, local] = part
        .trim()
        .replace(/^type\s+/, "")
        .split(/\s+as\s+/);
      if (imported) imports.push({ imported, local: local ?? imported, source: match[2] ?? "" });
    }
  }
  return imports;
}

class Reader {
  position = 0;
  readonly elements: JsxElement[] = [];
  private readonly lineStarts: number[] = [0];

  constructor(readonly source: string) {
    for (let index = 0; index < source.length; index++)
      if (source[index] === "\n") this.lineStarts.push(index + 1);
  }

  lineAt(index: number): number {
    let low = 0;
    let high = this.lineStarts.length - 1;
    while (low < high) {
      const middle = Math.ceil((low + high) / 2);
      if ((this.lineStarts[middle] ?? 0) <= index) low = middle;
      else high = middle - 1;
    }
    return low + 1;
  }

  private readonly comments = new Map<number, number>();

  /** Whether the `<` at `index` begins an element rather than a comparison or a generic. */
  private startsElement(index: number): boolean {
    const next = this.source[index + 1] ?? "";
    if (next !== ">" && !IDENT_START.test(next)) return false;
    let back = index - 1;
    while (back >= 0) {
      if (/\s/.test(this.source[back] ?? "")) {
        back--;
        continue;
      }
      const comment = this.comments.get(back + 1);
      if (comment === undefined) break;
      back = comment - 1;
    }
    if (back < 0) return true;
    const before = this.source[back] ?? "";
    if ("(,=:?&|{};>[".includes(before)) return true;
    // `return <A/>`, `=> <A/>` and the like: a keyword before it, or an arrow.
    const word = /(?:return|default|case|yield|await)$/.exec(
      this.source.slice(Math.max(0, back - 7), back + 1),
    );
    return word !== null && back !== index - 1;
  }

  /** Skip a string, template or comment starting at `position`; `true` if it skipped one. */
  private skipLiteral(): boolean {
    const char = this.source[this.position];
    const pair = this.source.slice(this.position, this.position + 2);
    if (pair === "//") {
      const end = this.source.indexOf("\n", this.position);
      this.comments.set(end === -1 ? this.source.length : end, this.position);
      this.position = end === -1 ? this.source.length : end;
      return true;
    }
    if (pair === "/*") {
      const end = this.source.indexOf("*/", this.position + 2);
      this.comments.set(end === -1 ? this.source.length : end + 2, this.position);
      this.position = end === -1 ? this.source.length : end + 2;
      return true;
    }
    if (char === '"' || char === "'") {
      this.position++;
      while (this.position < this.source.length && this.source[this.position] !== char) {
        if (this.source[this.position] === "\\") this.position++;
        this.position++;
      }
      this.position++;
      return true;
    }
    if (char === "`") {
      this.position++;
      while (this.position < this.source.length && this.source[this.position] !== "`") {
        if (this.source[this.position] === "\\") this.position += 2;
        else if (this.source.slice(this.position, this.position + 2) === "${") {
          this.position += 2;
          this.code("}", undefined, undefined);
        } else this.position++;
      }
      this.position++;
      return true;
    }
    return false;
  }

  /**
   * Read JavaScript up to the `}` that closes the brace the caller opened (or the end of the
   * source when `until` is empty), collecting every element in it. Returns the text read.
   */
  code(until: "}" | "", parent: JsxElement | undefined, children: JsxChild[] | undefined): string {
    const start = this.position;
    let depth = 0;
    while (this.position < this.source.length) {
      const char = this.source[this.position];
      if (this.skipLiteral()) continue;
      if (char === "<" && this.startsElement(this.position)) {
        const element = this.element(parent);
        if (element && children) children.push({ kind: "element", element });
        continue;
      }
      if (char === "{") depth++;
      if (char === "}") {
        if (depth === 0 && until === "}") {
          const text = this.source.slice(start, this.position);
          this.position++;
          return text;
        }
        depth--;
      }
      this.position++;
    }
    return this.source.slice(start);
  }

  private skipSpace(): void {
    while (this.position < this.source.length && /\s/.test(this.source[this.position] ?? ""))
      this.position++;
  }

  private name(): string {
    const start = this.position;
    while (this.position < this.source.length && IDENT.test(this.source[this.position] ?? ""))
      this.position++;
    return this.source.slice(start, this.position);
  }

  /** Read one element at the `<` under `position`. */
  element(parent: JsxElement | undefined): JsxElement | undefined {
    const line = this.lineAt(this.position);
    this.position++;
    const tag = this.name();
    const element: JsxElement = {
      tag,
      attributes: [],
      hasSpread: false,
      children: [],
      parent,
      line,
    };
    this.elements.push(element);
    for (;;) {
      this.skipSpace();
      const char = this.source[this.position];
      if (char === undefined) return element;
      if (char === "/" && this.source[this.position + 1] === ">") {
        this.position += 2;
        return element;
      }
      if (char === ">") {
        this.position++;
        break;
      }
      if (char === "{") {
        this.position++;
        this.code("}", element, undefined);
        element.hasSpread = true;
        continue;
      }
      if (!IDENT_START.test(char)) {
        this.position++;
        continue;
      }
      const attributeLine = this.lineAt(this.position);
      const name = this.name();
      this.skipSpace();
      if (this.source[this.position] !== "=") {
        element.attributes.push({ name, kind: "none", value: "", line: attributeLine });
        continue;
      }
      this.position++;
      this.skipSpace();
      const quote = this.source[this.position];
      if (quote === '"' || quote === "'") {
        const end = this.source.indexOf(quote, this.position + 1);
        const stop = end === -1 ? this.source.length : end;
        element.attributes.push({
          name,
          kind: "string",
          value: this.source.slice(this.position + 1, stop),
          line: attributeLine,
        });
        this.position = stop + 1;
      } else if (quote === "{") {
        this.position++;
        const value = this.code("}", element, undefined);
        element.attributes.push({ name, kind: "expression", value, line: attributeLine });
      }
    }
    this.children(element);
    return element;
  }

  /** Read an open element's children, up to and including its closing tag. */
  private children(element: JsxElement): void {
    let text = "";
    const flush = (): void => {
      if (text.trim() !== "") element.children.push({ kind: "text", text: text.trim() });
      text = "";
    };
    while (this.position < this.source.length) {
      const char = this.source[this.position];
      if (char === "<" && this.source[this.position + 1] === "/") {
        flush();
        const end = this.source.indexOf(">", this.position);
        this.position = end === -1 ? this.source.length : end + 1;
        return;
      }
      // Between an element's tags a `<` before a name is always a tag, whatever precedes it.
      if (char === "<" && /[A-Za-z_$>]/.test(this.source[this.position + 1] ?? "")) {
        flush();
        const child = this.element(element);
        if (child) element.children.push({ kind: "element", element: child });
        continue;
      }
      if (char === "{") {
        flush();
        this.position++;
        const inner: JsxChild[] = [];
        const expression = this.code("}", element, inner);
        // Elements inside a `{...}` are children too; the rest is an expression.
        element.children.push(...inner);
        if (expression.trim() !== "" && !/^\s*\/\*[\s\S]*\*\/\s*$/.test(expression))
          element.children.push({ kind: "expression", text: expression.trim() });
        continue;
      }
      text += char;
      this.position++;
    }
    flush();
  }
}

/** Read the elements and imports of a TSX/JSX snippet. */
export function readJsx(code: string): JsxFile {
  const reader = new Reader(code);
  reader.code("", undefined, undefined);
  return { elements: reader.elements, imports: readImports(code) };
}

/** Whether `element` has an ancestor whose tag is `tag`. */
export function hasAncestor(element: JsxElement, tag: string): boolean {
  for (let up = element.parent; up; up = up.parent) if (up.tag === tag) return true;
  return false;
}

/** Every element below `element`, at any depth. */
export function descendants(element: JsxElement): JsxElement[] {
  const out: JsxElement[] = [];
  for (const child of element.children)
    if (child.kind === "element") out.push(child.element, ...descendants(child.element));
  return out;
}

export function attribute(element: JsxElement, name: string): JsxAttribute | undefined {
  return element.attributes.find((candidate) => candidate.name === name);
}
