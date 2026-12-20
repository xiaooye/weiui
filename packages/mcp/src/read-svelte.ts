import type { AST } from "svelte/compiler";
import { type JsxAttribute, type JsxElement, type JsxFile, readImports } from "./jsx.js";

const EVENT_NAMES = [
  "Click",
  "DoubleClick",
  "KeyDown",
  "KeyUp",
  "KeyPress",
  "Focus",
  "FocusIn",
  "FocusOut",
  "Blur",
  "Change",
  "Input",
  "Submit",
  "PointerDown",
  "PointerUp",
  "PointerMove",
  "PointerEnter",
  "PointerLeave",
  "PointerOver",
  "PointerOut",
  "PointerCancel",
  "MouseDown",
  "MouseUp",
  "MouseMove",
  "MouseEnter",
  "MouseLeave",
  "MouseOver",
  "MouseOut",
  "TouchStart",
  "TouchMove",
  "TouchEnd",
  "TouchCancel",
  "Drag",
  "DragStart",
  "DragEnd",
  "DragEnter",
  "DragLeave",
  "DragOver",
  "Drop",
  "Scroll",
  "Wheel",
  "ContextMenu",
  "AnimationStart",
  "AnimationEnd",
  "AnimationIteration",
  "TransitionEnd",
];

function eventName(name: string): string {
  const event =
    name === "dblclick" ? "DoubleClick" : EVENT_NAMES.find((item) => item.toLowerCase() === name);
  return `on${event ?? name.charAt(0).toUpperCase() + name.slice(1)}`;
}

function propName(name: string): string {
  switch (name) {
    case "class":
      return "className";
    case "tabindex":
      return "tabIndex";
    case "readonly":
      return "readOnly";
    case "for":
      return "htmlFor";
    case "autofocus":
      return "autoFocus";
    default:
      return /^on[a-z]/.test(name) ? eventName(name.slice(2)) : name;
  }
}

/** Adapt Svelte's parsed template to the shared usage-rule representation. */
export async function readSvelte(code: string): Promise<JsxFile> {
  const { parse } = await import("svelte/compiler");
  const elements: JsxElement[] = [];
  const imports: JsxFile["imports"] = [];
  const limitations: NonNullable<JsxFile["limitations"]> = [];
  const lineAt = (offset: number): number => code.slice(0, offset).split("\n").length;
  const limit = (offset: number, message: string): void => {
    limitations.push({ line: lineAt(offset), message });
  };
  const source = (node: object): string => {
    // Svelte uses Acorn nodes with source offsets, which are absent in its ESTree types.
    const { start, end } = node as { start: number; end: number };
    return code.slice(start, end);
  };

  let root: AST.Root;
  try {
    root = parse(code, { modern: true });
  } catch (error) {
    const position = error as { start?: { line?: number }; message?: string };
    limitations.push({
      line: position.start?.line ?? 1,
      message: `Svelte template could not be parsed: ${position.message ?? String(error)}`,
    });
    return { elements, imports, limitations };
  }

  for (const script of [root.module, root.instance]) {
    if (!script) continue;
    for (const statement of script.content.body) {
      if (statement.type !== "ImportDeclaration" || typeof statement.source.value !== "string")
        continue;
      imports.push(...readImports(source(statement)));
      for (const specifier of statement.specifiers) {
        if (specifier.type === "ImportSpecifier") continue;
        imports.push({
          local: specifier.local.name,
          imported: specifier.type === "ImportDefaultSpecifier" ? "default" : "*",
          source: statement.source.value,
        });
      }
    }
  }

  function expressionValue(name: string, node: object, line: number): JsxAttribute {
    return { name, kind: "expression", value: source(node), line };
  }

  function readValue(name: string, node: AST.Attribute | AST.StyleDirective): JsxAttribute {
    const line = lineAt(node.start);
    if (node.value === true) return { name, kind: "none", value: "", line };
    const chunks = Array.isArray(node.value) ? node.value : [node.value];
    const only = chunks.length === 1 ? chunks[0] : undefined;
    if (only?.type === "ExpressionTag") {
      const expression = only.expression;
      if (expression.type === "Literal" && typeof expression.value === "string")
        return { name, kind: "string", value: expression.value, line };
      if (expression.type !== "Literal")
        limit(node.start, `Value of ${name} is dynamic and cannot be evaluated statically.`);
      return expressionValue(name, expression, line);
    }
    if (chunks.every((chunk) => chunk.type === "Text"))
      return { name, kind: "string", value: chunks.map((chunk) => chunk.data).join(""), line };
    limit(node.start, `Interpolated value of ${name} cannot be evaluated statically.`);
    return { name, kind: "expression", value: chunks.map(source).join(""), line };
  }

  function readAttributes(node: AST.ElementLike, element: JsxElement): void {
    for (const attr of node.attributes) {
      const line = lineAt(attr.start);
      switch (attr.type) {
        case "Attribute":
          element.attributes.push(readValue(propName(attr.name), attr));
          break;
        case "SpreadAttribute":
          element.hasSpread = true;
          limit(attr.start, "Spread props cannot be resolved statically.");
          break;
        case "BindDirective": {
          const name = attr.name === "this" ? "ref" : propName(attr.name);
          element.attributes.push(expressionValue(name, attr.expression, line));
          if (node.type === "Component" && attr.name !== "this")
            element.attributes.push(
              expressionValue(
                `on${name.charAt(0).toUpperCase()}${name.slice(1)}Change`,
                attr.expression,
                line,
              ),
            );
          limit(attr.start, `The bound value of ${name} is dynamic.`);
          break;
        }
        case "OnDirective":
          element.attributes.push(
            attr.expression
              ? expressionValue(eventName(attr.name), attr.expression, line)
              : { name: eventName(attr.name), kind: "none", value: "", line },
          );
          break;
        case "ClassDirective":
          if (attr.expression.type !== "Literal")
            limit(attr.start, "The conditional class may be applied at runtime.");
          if (attr.expression.type !== "Literal" || attr.expression.value)
            element.attributes.push({ name: "className", kind: "string", value: attr.name, line });
          break;
        case "StyleDirective": {
          const value = readValue("style", attr);
          element.attributes.push({
            name: "style",
            kind: "string",
            value: `${attr.name}: ${value.kind === "string" ? value.value : "dynamic"}`,
            line,
          });
          if (value.kind === "none")
            limit(attr.start, `The shorthand style value of ${attr.name} is dynamic.`);
          break;
        }
        case "UseDirective":
        case "AttachTag":
          element.hasSpread = true;
          limit(attr.start, "An action or attachment may change the rendered attributes.");
          break;
        default:
          break;
      }
    }
  }

  function visit(fragment: AST.Fragment | null | undefined, parent?: JsxElement): void {
    if (!fragment) return;
    for (const node of fragment.nodes) {
      if ("fragment" in node && "attributes" in node) {
        const element: JsxElement = {
          tag: node.name,
          line: lineAt(node.start),
          parent,
          attributes: [],
          children: [],
          hasSpread: false,
        };
        if (
          node.type === "SvelteComponent" ||
          node.type === "SvelteElement" ||
          node.type === "SvelteSelf"
        ) {
          element.hasSpread = true;
          limit(node.start, "The dynamic element or component type cannot be resolved statically.");
        }
        readAttributes(node, element);
        elements.push(element);
        parent?.children.push({ kind: "element", element });
        visit(node.fragment, element);
        continue;
      }
      switch (node.type) {
        case "Text":
          if (node.data.trim()) parent?.children.push({ kind: "text", text: node.data.trim() });
          break;
        case "ExpressionTag":
          if (node.expression.type === "Literal") {
            if (
              typeof node.expression.value === "string" ||
              typeof node.expression.value === "number"
            )
              parent?.children.push({ kind: "text", text: String(node.expression.value) });
          } else {
            limit(node.start, "Rendered expression content cannot be determined statically.");
            parent?.children.push({ kind: "expression", text: source(node.expression) });
          }
          break;
        case "HtmlTag":
        case "RenderTag":
          limit(node.start, "Rendered HTML or snippet content cannot be determined statically.");
          if (parent) {
            parent.hasSpread = true;
            parent.children.push({ kind: "expression", text: source(node.expression) });
          }
          break;
        case "IfBlock":
          limit(
            node.start,
            "Conditional branches are inspected structurally, without evaluating their condition.",
          );
          visit(node.consequent, parent);
          visit(node.alternate, parent);
          break;
        case "EachBlock":
          limit(
            node.start,
            "Loop bodies are inspected structurally, without evaluating their iterations.",
          );
          visit(node.body, parent);
          visit(node.fallback, parent);
          break;
        case "AwaitBlock":
          limit(
            node.start,
            "Await branches are inspected structurally, without resolving their promise.",
          );
          visit(node.pending, parent);
          visit(node.then, parent);
          visit(node.catch, parent);
          break;
        case "KeyBlock":
          visit(node.fragment, parent);
          break;
        case "SnippetBlock":
          limit(
            node.start,
            "Snippet declarations are inspected structurally; their render location is unknown.",
          );
          visit(node.body);
          break;
        default:
          break;
      }
    }
  }

  visit(root.fragment);
  return { elements, imports, limitations };
}
