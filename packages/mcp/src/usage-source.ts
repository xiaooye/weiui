import { componentNames, partTag, pascal } from "./component-facts.js";
import { type JsxFile, readJsx } from "./jsx.js";
import { readHtml } from "./read-html.js";
import { readSvelte } from "./read-svelte.js";
import { readVue } from "./read-vue.js";
import { partNamesFor } from "./spec-index.js";
export type UsageSyntax = "jsx" | "vue" | "svelte" | "html";
// Prefer explicit syntax, then a recognized extension. Ambiguous fragments default to JSX.
function detect(code: string, path = ""): UsageSyntax {
  const extension = path.toLowerCase().split(".").at(-1);
  if (extension === "vue" || extension === "svelte") return extension;
  if (extension === "htm" || extension === "html") return "html";
  if (extension === "jsx" || extension === "tsx") return "jsx";
  if (/<template(?:\s|>)|<script\s+setup\b|\bv-(?:model|bind|if)(?:\.|:|=)/.test(code))
    return "vue";
  if (/\{[#@](?:if|each|await|render|html)\b|\bbind:\w+=|["'][^"']+\/svelte["']/.test(code))
    return "svelte";
  if (/<wui-[\w-]+\b/i.test(code)) return "html";
  return "jsx";
}
function vueNames(file: JsxFile) {
  const names = new Map<string, string>();
  for (const name of componentNames()) {
    names.set(name.toLowerCase(), name);
    for (const part of partNamesFor(name)) {
      const tag = partTag(name, part);
      names.set(tag.toLowerCase(), tag);
    }
  }
  for (const item of file.imports) names.set(item.local.toLowerCase(), item.local);
  for (const el of file.elements) {
    if (!el.tag.includes("-") && !el.tag.startsWith("Wui")) continue;
    const local = pascal(el.tag);
    const name =
      names.get(local.toLowerCase()) ?? names.get(local.replace(/^Wui/, "").toLowerCase());
    if (name) Object.assign(el, { tag: name });
  }
}
export async function readUsage(
  code: string,
  path?: string,
  explicit?: UsageSyntax,
): Promise<JsxFile> {
  const syntax = explicit ?? detect(code, path);
  const file =
    syntax === "vue"
      ? await readVue(code)
      : syntax === "svelte"
        ? await readSvelte(code)
        : syntax === "html"
          ? await readHtml(code)
          : readJsx(code);
  file.syntax = syntax;
  if (syntax === "vue") vueNames(file);
  if (syntax === "jsx") {
    const limits: NonNullable<JsxFile["limitations"]> = [];
    for (const el of file.elements) {
      if (el.hasSpread)
        limits.push({ line: el.line, message: "Spread props cannot be resolved statically." });
      for (const a of el.attributes) {
        if (
          a.kind === "expression" &&
          /^(?:aria-|alt$|title$|description$|label$|duration$|actionLabel$|role$|style$|className$)/.test(
            a.name,
          ) &&
          !/^(['"]).*\1$/.test(a.value.trim())
        )
          limits.push({
            line: a.line,
            message: `The runtime value of ${a.name} cannot be verified statically.`,
          });
      }
    }
    file.limitations = limits;
  }
  return file;
}
