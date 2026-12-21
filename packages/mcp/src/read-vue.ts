import type { DirectiveNode, ElementNode, TemplateChildNode } from "@vue/compiler-dom";
import {
  camel,
  domPropName,
  type JsxElement,
  type JsxFile,
  type JsxImport,
  readImports,
} from "./jsx.js";

function upperFirst(name: string): string {
  return name.charAt(0).toUpperCase() + name.slice(1);
}

function propName(name: string): string {
  if (/^(aria-|data-)/.test(name)) return name;
  const normalized = camel(domPropName(name));
  return normalized === "modelValue" ? "value" : normalized;
}

const DOM_EVENTS: Record<string, string> = {
  dblclick: "DoubleClick",
  keydown: "KeyDown",
  keyup: "KeyUp",
  keypress: "KeyPress",
  focusin: "FocusIn",
  focusout: "FocusOut",
};

function changeHandler(name: string): string {
  return `on${upperFirst(propName(name))}Change`;
}

function eventName(name: string): string {
  if (name.startsWith("update:")) return changeHandler(name.slice("update:".length));
  return `on${DOM_EVENTS[name] ?? upperFirst(camel(name))}`;
}

export async function readVue(code: string): Promise<JsxFile> {
  const { NodeTypes, parse } = await import("@vue/compiler-dom");
  const elements: JsxElement[] = [];
  const imports: JsxImport[] = [];
  const limitations: Array<{ line: number; message: string }> = [];

  function limit(line: number, message: string): void {
    limitations.push({ line, message });
  }

  function directive(element: JsxElement, prop: DirectiveNode): void {
    const line = prop.loc.start.line;
    const name = prop.name;
    const argument = prop.arg;
    const fixed = argument?.type === NodeTypes.SIMPLE_EXPRESSION && argument.isStatic;
    const value = prop.exp?.loc.source ?? "";
    if ((argument && !fixed) || (!argument && (name === "bind" || name === "on"))) {
      element.hasSpread = true;
      limit(line, `${prop.rawName ?? `v-${name}`} supplies dynamic attributes.`);
      return;
    }
    const arg = fixed ? argument.content : "";
    const add = (attributeName: string, expression: string): void => {
      element.attributes.push({
        name: attributeName,
        kind: "expression",
        value: expression,
        line,
      });
    };
    if (name === "bind" && arg) {
      add(propName(arg), value || arg);
      if (!/^(?:true|false|null|-?\d+(?:\.\d+)?|"[^"\\]*"|'[^'\\]*')$/.test(value.trim()))
        limit(line, `Dynamic bound ${arg}.`);
    } else if (name === "on" && arg) {
      add(eventName(arg), value);
    } else if (name === "model") {
      const model = arg || "modelValue";
      add(propName(model), value);
      add(changeHandler(model), value);
      limit(line, `Dynamic model expression ${model}.`);
    } else if (name === "text" || name === "html") {
      element.children.push({ kind: "expression", text: value });
      element.hasSpread = true;
      limit(line, `v-${name} supplies dynamic content.`);
    } else if (["if", "else-if", "else", "for", "show", "slot"].includes(name)) {
      if (value || name === "else") limit(line, `Dynamic content from v-${name}.`);
    } else if (!["once", "memo", "pre", "cloak"].includes(name)) {
      element.hasSpread = true;
      limit(line, `Dynamic effects of v-${name}.`);
    }
  }

  function element(node: ElementNode, parent: JsxElement | undefined): void {
    if (node.tag === "script" || node.tag === "style") {
      if (node.tag === "script") {
        for (const child of node.children) {
          if (child.type === NodeTypes.TEXT) imports.push(...readImports(child.content));
        }
      }
      return;
    }
    if (
      node.tag === "template" &&
      !parent &&
      node.props.every((prop) => prop.type === NodeTypes.ATTRIBUTE)
    ) {
      const lang = node.props.find(
        (prop) => prop.type === NodeTypes.ATTRIBUTE && prop.name === "lang",
      );
      if (lang?.type === NodeTypes.ATTRIBUTE && lang.value?.content !== "html") {
        limit(node.loc.start.line, "Non-HTML template unsupported.");
        return;
      }
      if (node.props.some((prop) => prop.type === NodeTypes.ATTRIBUTE && prop.name === "src")) {
        limit(node.loc.start.line, "External template unavailable.");
        return;
      }
      for (const child of node.children) visit(child, parent);
      return;
    }
    const current: JsxElement = {
      tag: node.tag,
      line: node.loc.start.line,
      attributes: [],
      hasSpread: false,
      children: [],
      parent,
    };
    elements.push(current);
    if (parent) parent.children.push({ kind: "element", element: current });
    if (node.tag === "component" || node.tag === "slot") {
      current.hasSpread = true;
      if (parent) parent.hasSpread = true;
      limit(current.line, `Dynamic <${node.tag}> content.`);
    }
    for (const prop of node.props) {
      if (prop.type === NodeTypes.DIRECTIVE) directive(current, prop);
      else
        current.attributes.push({
          name: propName(prop.name),
          kind: prop.value ? "string" : "none",
          value: prop.value?.content ?? "",
          line: prop.loc.start.line,
        });
    }
    for (const child of node.children) visit(child, current);
  }

  function visit(node: TemplateChildNode, parent: JsxElement | undefined): void {
    if (node.type === NodeTypes.ELEMENT) element(node, parent);
    else if (node.type === NodeTypes.TEXT && node.content.trim()) {
      parent?.children.push({ kind: "text", text: node.content.trim() });
    } else if (node.type === NodeTypes.INTERPOLATION) {
      parent?.children.push({ kind: "expression", text: node.content.loc.source });
      limit(node.loc.start.line, "Dynamic Vue interpolation.");
    }
  }

  const ast = parse(code, {
    onError: (error) => limit(error.loc?.start.line ?? 1, `Vue template: ${error.message}`),
  });
  // A malformed template does not provide a reliable component tree for the usage rules.
  if (!limitations.length) for (const child of ast.children) visit(child, undefined);
  return { syntax: "vue", elements, imports, limitations };
}
