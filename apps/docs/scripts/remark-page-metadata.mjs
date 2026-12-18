// Every MDX page gets a title and a description for crawlers and link previews, from the page
// itself: its `# Heading` and its first paragraph. A page that exports its own `metadata` keeps it.
// The plugin adds `export const metadata = { title, description }` to the page's module, which
// Next.js reads as the page's metadata. An English page under `src/app/(en)` also gets its
// `alternates`: its canonical address and one `hreflang` entry per language that has the page
// (a language without a translation of it is not named), plus `x-default`.
import { existsSync } from "node:fs";
import { publicText } from "@weiui/core/distribution";

const SITE = "WeiUI";
const FALLBACK =
  "An accessibility-first, layered design system: WCAG 2.2 AA guaranteed for its own components";

/** The plain text of a node: text and inline code, links by their label, no embedded components. */
function textOf(node) {
  if (typeof node.value === "string" && node.type !== "mdxjsEsm" && !node.type.startsWith("mdx"))
    return node.value;
  if (node.type.startsWith("mdx")) return "";
  return (node.children ?? []).map(textOf).join("");
}

/** At most `limit` characters, cut at a word, and at a sentence end when one is near. */
export function summarize(text, limit = 160) {
  const flat = text.replace(/\s+/g, " ").trim();
  if (flat.length <= limit) return flat;
  const cut = flat.slice(0, limit);
  const sentence = Math.max(cut.lastIndexOf(". "), cut.lastIndexOf("。"));
  if (sentence > limit * 0.5) return cut.slice(0, sentence + 1);
  // Chinese has no spaces to cut at: cut at the limit.
  if (!cut.includes(" ")) return `${cut}…`;
  return `${cut.slice(0, cut.lastIndexOf(" ")).replace(/[,;:(\-–—]$/, "")}…`;
}

/** A string, or an object of them, as the syntax tree of its literal. */
const literal = (value) =>
  typeof value === "string"
    ? { type: "Literal", value, raw: JSON.stringify(value) }
    : {
        type: "ObjectExpression",
        properties: Object.entries(value).map(([name, each]) => property(name, each)),
      };
const property = (name, value) => ({
  type: "Property",
  method: false,
  shorthand: false,
  computed: false,
  kind: "init",
  key: /^[A-Za-z_$][\w$]*$/.test(name)
    ? { type: "Identifier", name }
    : { type: "Literal", value: name, raw: JSON.stringify(name) },
  value: literal(value),
});

const EN_PAGES = "/src/app/(en)";

/**
 * The `alternates` of an English page, from where its file is: `languages` is the option of the
 * same name, each language's `hreflang` and URL prefix with the default language first.
 * `undefined` for a file that is not such a page (a translation: its route builds its own).
 */
export function alternatesOf(filePath, languages) {
  const path = (filePath ?? "").replace(/\\/g, "/");
  const at = path.lastIndexOf(EN_PAGES);
  if (at === -1 || !languages || languages.length === 0) return undefined;
  const route = path.slice(at + EN_PAGES.length).replace(/\/page\.mdx$/, "") || "/";
  const [first, ...others] = languages;
  const entries = [[first.hreflang, route]];
  for (const language of others) {
    const translation = `${path.slice(0, at)}/src/content/${language.locale}${route}/page.mdx`;
    if (existsSync(translation)) entries.push([language.hreflang, `${language.prefix}${route}`]);
  }
  entries.push(["x-default", route]);
  return { canonical: route, languages: Object.fromEntries(entries) };
}

/** The `export const metadata` node for a title and a description (and the alternates, if any). */
export function metadataNode(title, description, alternates) {
  const fields = { title, description, ...(alternates ? { alternates } : {}) };
  return {
    type: "mdxjsEsm",
    value: `export const metadata = ${JSON.stringify(fields)}`,
    data: {
      estree: {
        type: "Program",
        sourceType: "module",
        body: [
          {
            type: "ExportNamedDeclaration",
            specifiers: [],
            source: null,
            declaration: {
              type: "VariableDeclaration",
              kind: "const",
              declarations: [
                {
                  type: "VariableDeclarator",
                  id: { type: "Identifier", name: "metadata" },
                  init: literal(fields),
                },
              ],
            },
          },
        ],
      },
    },
  };
}

export default function remarkPageMetadata(options = {}) {
  return (tree, file) => {
    const own = tree.children.some(
      (node) =>
        node.type === "mdxjsEsm" &&
        /export\s+(const|let|var|function)\s+(metadata|generateMetadata)\b/.test(node.value),
    );
    if (own) return;
    const heading = tree.children.find((node) => node.type === "heading" && node.depth === 1);
    const first = tree.children.find(
      (node) => node.type === "paragraph" && summarize(textOf(node)).length >= 20,
    );
    const name = heading ? textOf(heading).trim() : "";
    const title = publicText(name === "" || name === SITE ? SITE : `${name} — ${SITE}`);
    const description = publicText(first ? summarize(textOf(first)) : FALLBACK);
    tree.children.push(
      metadataNode(title, description, alternatesOf(file?.path, options.languages)),
    );
  };
}
