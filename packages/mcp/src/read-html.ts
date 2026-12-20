import type { DefaultTreeAdapterMap } from "parse5";
import { componentNames, partTag, pascal } from "./component-facts.js";
import type { JsxElement, JsxFile } from "./jsx.js";
import { partNamesFor } from "./spec-index.js";

const key = (s: string) => s.replaceAll("-", "").toLowerCase();
const hosts = new Map(componentNames().map((n) => [key(n), n]));
// The step family registers its host under the common prefix of its parts.
hosts.set("step", "Stepper");
const camel = (s: string) => s.replace(/-([a-z])/g, (_, c: string) => c.toUpperCase());

/** Keep the browser's HTML tree, but resolve data-part only within its nearest host. */
export async function readHtml(code: string): Promise<JsxFile> {
  const { parseFragment } = await import("parse5");
  const elements: JsxElement[] = [];
  const limitations: NonNullable<JsxFile["limitations"]> = [];
  const parsed = parseFragment(code, {
    sourceCodeLocationInfo: true,
    onParseError: (e) => {
      limitations.push({ line: e.startLine, message: `HTML parse recovery (${e.code}).` });
    },
  });
  type Child = DefaultTreeAdapterMap["childNode"];
  const visit = (node: Child, parent?: JsxElement, owner?: string): void => {
    if (node.nodeName === "#text" && "value" in node)
      parent?.children.push({ kind: "text", text: node.value });
    if (!("tagName" in node) || ["style", "script"].includes(node.tagName)) return;
    const loc = node.sourceCodeLocation;
    const line = loc?.startLine ?? parent?.line ?? 1;
    const host = node.tagName.startsWith("wui-") ? node.tagName.slice(4) : undefined;
    const component = host ? (hosts.get(key(host)) ?? pascal(host)) : owner;
    const part = node.attrs.find((a) => a.name === "data-part")?.value;
    const known = part && component && partNamesFor(component).find((n) => key(n) === key(part));
    const tag =
      host && component ? component : component && known ? partTag(component, known) : node.tagName;
    if (part && component && !known)
      limitations.push({ line, message: `No Core part mapping for ${component}.${part}.` });
    const el: JsxElement = {
      tag,
      line,
      parent,
      children: [],
      hasSpread: false,
      attributes: node.attrs.map(({ name, value }) => {
        const at = loc?.attrs?.[name]?.startLine ?? line;
        const dynamic = /\{\{|\$\{|<%/.test(value);
        if (dynamic)
          limitations.push({ line: at, message: `Templated HTML value for ${name} is unknown.` });
        const attr =
          name === "class"
            ? "className"
            : host && !/^(?:data|aria)-/.test(name)
              ? camel(name)
              : name;
        return { name: attr, line: at, kind: dynamic ? "expression" : "string", value };
      }),
    };
    elements.push(el);
    parent?.children.push({ kind: "element", element: el });
    for (const child of "content" in node ? node.content.childNodes : node.childNodes)
      visit(child, el, component);
  };
  for (const child of parsed.childNodes) visit(child);
  return { elements, imports: [], limitations };
}
