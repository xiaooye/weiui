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
  readonly sourceTag?: string;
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

export function camel(name: string): string {
  return name.replace(/-([a-z])/g, (_, letter: string) => letter.toUpperCase());
}

export function domPropName(name: string): string {
  const names: Record<string, string> = {
    class: "className",
    tabindex: "tabIndex",
    readonly: "readOnly",
    for: "htmlFor",
    autofocus: "autoFocus",
  };
  return Object.hasOwn(names, name) ? (names[name] ?? name) : name;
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

/** Read the elements and imports of a TSX/JSX snippet. */
export function readJsx(source: string): JsxFile {
  let position = 0;
  const elements: JsxElement[] = [];
  const lineStarts = [0];
  for (let index = 0; index < source.length; index++)
    if (source[index] === "\n") lineStarts.push(index + 1);

  function lineAt(index: number): number {
    let low = 0;
    let high = lineStarts.length - 1;
    while (low < high) {
      const middle = Math.ceil((low + high) / 2);
      if ((lineStarts[middle] ?? 0) <= index) low = middle;
      else high = middle - 1;
    }
    return low + 1;
  }

  const comments = new Map<number, number>();

  /** Whether the `<` at `index` begins an element rather than a comparison or a generic. */
  function startsElement(index: number): boolean {
    const next = source[index + 1] ?? "";
    if (next !== ">" && !IDENT_START.test(next)) return false;
    let back = index - 1;
    while (back >= 0) {
      if (/\s/.test(source[back] ?? "")) {
        back--;
        continue;
      }
      const comment = comments.get(back + 1);
      if (comment === undefined) break;
      back = comment - 1;
    }
    if (back < 0) return true;
    const before = source[back] ?? "";
    if ("(,=:?&|{};>[".includes(before)) return true;
    // `return <A/>`, `=> <A/>` and the like: a keyword before it, or an arrow.
    const word = /(?:return|default|case|yield|await)$/.exec(
      source.slice(Math.max(0, back - 7), back + 1),
    );
    return word !== null && back !== index - 1;
  }

  /** Skip a string, template or comment starting at `position`; `true` if it skipped one. */
  function skipLiteral(): boolean {
    const char = source[position];
    const pair = source.slice(position, position + 2);
    if (pair === "//") {
      const end = source.indexOf("\n", position);
      comments.set(end === -1 ? source.length : end, position);
      position = end === -1 ? source.length : end;
      return true;
    }
    if (pair === "/*") {
      const end = source.indexOf("*/", position + 2);
      comments.set(end === -1 ? source.length : end + 2, position);
      position = end === -1 ? source.length : end + 2;
      return true;
    }
    if (char === '"' || char === "'") {
      position++;
      while (position < source.length && source[position] !== char) {
        if (source[position] === "\\") position++;
        position++;
      }
      position++;
      return true;
    }
    if (char === "`") {
      position++;
      while (position < source.length && source[position] !== "`") {
        if (source[position] === "\\") position += 2;
        else if (source.slice(position, position + 2) === "${") {
          position += 2;
          readCode("}", undefined, undefined);
        } else position++;
      }
      position++;
      return true;
    }
    return false;
  }

  /**
   * Read JavaScript up to the `}` that closes the brace the caller opened (or the end of the
   * source when `until` is empty), collecting every element in it. Returns the text read.
   */
  function readCode(
    until: "}" | "",
    parent: JsxElement | undefined,
    children: JsxChild[] | undefined,
  ): string {
    const start = position;
    let depth = 0;
    while (position < source.length) {
      const char = source[position];
      if (skipLiteral()) continue;
      if (char === "<" && startsElement(position)) {
        const nested = readElement(parent);
        if (nested && children) children.push({ kind: "element", element: nested });
        continue;
      }
      if (char === "{") depth++;
      if (char === "}") {
        if (depth === 0 && until === "}") {
          const text = source.slice(start, position);
          position++;
          return text;
        }
        depth--;
      }
      position++;
    }
    return source.slice(start);
  }

  function skipSpace(): void {
    while (position < source.length && /\s/.test(source[position] ?? "")) position++;
  }

  function name(): string {
    const start = position;
    while (position < source.length && IDENT.test(source[position] ?? "")) position++;
    return source.slice(start, position);
  }

  /** Read one element at the `<` under `position`. */
  function readElement(parent: JsxElement | undefined): JsxElement | undefined {
    const line = lineAt(position);
    position++;
    const tag = name();
    const element: JsxElement = {
      tag,
      attributes: [],
      hasSpread: false,
      children: [],
      parent,
      line,
    };
    elements.push(element);
    for (;;) {
      skipSpace();
      const char = source[position];
      if (char === undefined) return element;
      if (char === "/" && source[position + 1] === ">") {
        position += 2;
        return element;
      }
      if (char === ">") {
        position++;
        break;
      }
      if (char === "{") {
        position++;
        readCode("}", element, undefined);
        element.hasSpread = true;
        continue;
      }
      if (!IDENT_START.test(char)) {
        position++;
        continue;
      }
      const attributeLine = lineAt(position);
      const attrName = name();
      skipSpace();
      if (source[position] !== "=") {
        element.attributes.push({ name: attrName, kind: "none", value: "", line: attributeLine });
        continue;
      }
      position++;
      skipSpace();
      const quote = source[position];
      if (quote === '"' || quote === "'") {
        const end = source.indexOf(quote, position + 1);
        const stop = end === -1 ? source.length : end;
        element.attributes.push({
          name: attrName,
          kind: "string",
          value: source.slice(position + 1, stop),
          line: attributeLine,
        });
        position = stop + 1;
      } else if (quote === "{") {
        position++;
        const value = readCode("}", element, undefined);
        element.attributes.push({ name: attrName, kind: "expression", value, line: attributeLine });
      }
    }
    children(element);
    return element;
  }

  /** Read an open element's children, up to and including its closing tag. */
  function children(element: JsxElement): void {
    let text = "";
    const flush = (): void => {
      if (text.trim() !== "") element.children.push({ kind: "text", text: text.trim() });
      text = "";
    };
    while (position < source.length) {
      const char = source[position];
      if (char === "<" && source[position + 1] === "/") {
        flush();
        const end = source.indexOf(">", position);
        position = end === -1 ? source.length : end + 1;
        return;
      }
      // Between an element's tags a `<` before a name is always a tag, whatever precedes it.
      if (char === "<" && /[A-Za-z_$>]/.test(source[position + 1] ?? "")) {
        flush();
        const child = readElement(element);
        if (child) element.children.push({ kind: "element", element: child });
        continue;
      }
      if (char === "{") {
        flush();
        position++;
        const inner: JsxChild[] = [];
        const expression = readCode("}", element, inner);
        // Elements inside a `{...}` are children too; the rest is an expression.
        element.children.push(...inner);
        if (expression.trim() !== "" && !/^\s*\/\*[\s\S]*\*\/\s*$/.test(expression))
          element.children.push({ kind: "expression", text: expression.trim() });
        continue;
      }
      text += char;
      position++;
    }
    flush();
  }
  readCode("", undefined, undefined);
  return { elements, imports: readImports(source) };
}

/** Whether `element` has an ancestor whose tag is `tag`. */
export function hasAncestor(element: JsxElement, tag: string): boolean {
  for (let up = element.parent; up; up = up.parent) if (up.tag === tag) return true;
  return false;
}

/** Every element below `element`, excluding subtrees rooted at skipped nodes. */
export function descendants(
  element: JsxElement,
  skip?: (node: JsxElement) => boolean,
): JsxElement[] {
  const out: JsxElement[] = [];
  for (const child of element.children)
    if (child.kind === "element" && !skip?.(child.element))
      out.push(child.element, ...descendants(child.element, skip));
  return out;
}

export function attribute(element: JsxElement, name: string): JsxAttribute | undefined {
  return element.attributes.find((candidate) => candidate.name === name);
}
