import type { DirectiveNode, ElementNode, TemplateChildNode } from "@vue/compiler-dom";
import { type JsxElement, type JsxFile, type JsxImport, readImports } from "./jsx.js";

function camel(name: string): string {
  return name.replace(/-([a-z])/g, (_, letter: string) => letter.toUpperCase());
}

function upperFirst(name: string): string {
  return name.charAt(0).toUpperCase() + name.slice(1);
}

function propName(name: string): string {
  if (/^(aria-|data-)/.test(name)) return name;
  if (name === "class") return "className";
  if (name === "for") return "htmlFor";
  if (name === "tabindex") return "tabIndex";
  if (name === "readonly") return "readOnly";
  if (name === "autofocus") return "autoFocus";
  const normalized = camel(name);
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
  class VueReader {
    readonly elements: JsxElement[] = [];
    readonly imports: JsxImport[] = [];
    readonly limitations: Array<{ line: number; message: string }> = [];

    private limit(line: number, message: string): void {
      this.limitations.push({ line, message });
    }

    private directive(element: JsxElement, prop: DirectiveNode): void {
      const line = prop.loc.start.line;
      const name = prop.name;
      const argument = prop.arg;
      const fixed = argument?.type === NodeTypes.SIMPLE_EXPRESSION && argument.isStatic;
      const value = prop.exp?.loc.source ?? "";
      if ((argument && !fixed) || (!argument && (name === "bind" || name === "on"))) {
        element.hasSpread = true;
        this.limit(line, `${prop.rawName ?? `v-${name}`} can supply attributes dynamically.`);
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
          this.limit(line, `Cannot evaluate the bound value of ${arg} statically.`);
      } else if (name === "on" && arg) {
        add(eventName(arg), value);
      } else if (name === "model") {
        const model = arg || "modelValue";
        add(propName(model), value);
        add(changeHandler(model), value);
        this.limit(line, `Cannot evaluate the model expression of ${model} statically.`);
      } else if (name === "text" || name === "html") {
        element.children.push({ kind: "expression", text: value });
        element.hasSpread = true;
        this.limit(line, `v-${name} supplies content dynamically.`);
      } else if (["if", "else-if", "else", "for", "show", "slot"].includes(name)) {
        if (value || name === "else")
          this.limit(line, `Cannot determine rendered content from v-${name} statically.`);
      } else if (!["once", "memo", "pre", "cloak"].includes(name)) {
        element.hasSpread = true;
        this.limit(line, `Cannot determine the effects of v-${name} statically.`);
      }
    }

    private element(node: ElementNode, parent: JsxElement | undefined): void {
      if (node.tag === "script" || node.tag === "style") {
        if (node.tag === "script") {
          for (const child of node.children) {
            if (child.type === NodeTypes.TEXT) this.imports.push(...readImports(child.content));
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
          this.limit(node.loc.start.line, "Cannot read a non-HTML Vue template statically.");
          return;
        }
        if (node.props.some((prop) => prop.type === NodeTypes.ATTRIBUTE && prop.name === "src")) {
          this.limit(
            node.loc.start.line,
            "Cannot read an external Vue template from this snippet.",
          );
          return;
        }
        for (const child of node.children) this.child(child, parent);
        return;
      }
      const element: JsxElement = {
        tag: node.tag,
        line: node.loc.start.line,
        attributes: [],
        hasSpread: false,
        children: [],
        parent,
      };
      this.elements.push(element);
      if (parent) parent.children.push({ kind: "element", element });
      if (node.tag === "component" || node.tag === "slot") {
        element.hasSpread = true;
        if (parent) parent.hasSpread = true;
        this.limit(element.line, `Cannot resolve <${node.tag}> content statically.`);
      }
      for (const prop of node.props) {
        if (prop.type === NodeTypes.DIRECTIVE) this.directive(element, prop);
        else
          element.attributes.push({
            name: propName(prop.name),
            kind: prop.value ? "string" : "none",
            value: prop.value?.content ?? "",
            line: prop.loc.start.line,
          });
      }
      for (const child of node.children) this.child(child, element);
    }

    private child(node: TemplateChildNode, parent: JsxElement | undefined): void {
      if (node.type === NodeTypes.ELEMENT) this.element(node, parent);
      else if (node.type === NodeTypes.TEXT && node.content.trim()) {
        parent?.children.push({ kind: "text", text: node.content.trim() });
      } else if (node.type === NodeTypes.INTERPOLATION) {
        parent?.children.push({ kind: "expression", text: node.content.loc.source });
        this.limit(node.loc.start.line, "Cannot evaluate interpolated Vue content statically.");
      }
    }

    read(code: string): JsxFile {
      const ast = parse(code, {
        onError: (error) =>
          this.limit(error.loc?.start.line ?? 1, `Vue template: ${error.message}`),
      });
      const parseFailed = this.limitations.length > 0;
      // A malformed template does not provide a reliable component tree for the usage rules.
      if (!parseFailed) for (const child of ast.children) this.child(child, undefined);
      return {
        syntax: "vue",
        elements: this.elements,
        imports: this.imports,
        limitations: this.limitations,
      };
    }
  }

  return new VueReader().read(code);
}
