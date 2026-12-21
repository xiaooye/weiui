// Every MDX page gets a title and a description for crawlers and link previews, from the page
// itself: its `# Heading`, introduction and main sections. A page that exports its own `metadata` keeps it.
// The plugin adds `export const metadata = { title, description }` to the page's module, which
// Next.js reads as the page's metadata. An English page under `src/app/(en)` also gets its
// `alternates`: its canonical address and one `hreflang` entry per language that has the page
// (a language without a translation of it is not named), plus `x-default`.
import { existsSync } from "node:fs";
import { publicText } from "@weiui/core/distribution";

const SITE = "WeiUI";
const FALLBACK =
  "A layered design system with WCAG 2.2 AA as the accessibility target for its components";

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
  const cut = flat.slice(0, limit - 1);
  const sentence = Math.max(cut.lastIndexOf(". "), cut.lastIndexOf("。"));
  if (sentence > limit * 0.5) return cut.slice(0, sentence + 1);
  // Chinese has no spaces to cut at: cut at the limit.
  if (/\p{Script=Han}/u.test(cut) || !cut.includes(" ")) return `${cut}…`;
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
  const fields = {
    title,
    description,
    ...(alternates
      ? {
          alternates,
          openGraph: {
            type: "website",
            siteName: SITE,
            title,
            description,
            url: alternates.canonical,
            locale: "en_US",
          },
          twitter: { card: "summary", title, description },
        }
      : {}),
  };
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
    const name = heading ? textOf(heading).trim() : "";
    const path = (file?.path ?? "").replace(/\\/g, "/");
    const chinese = path.includes("/src/content/zh/");
    const intro = tree.children.find(
      (node) => node.type === "paragraph" && textOf(node).trim() !== "",
    );
    let summary = intro ? textOf(intro).trim() : "";
    // An introductory sentence may be very short; section names help distinguish reference pages
    // and make the snippet useful without guessing runtime support or features.
    if (summary.length < (chinese ? 35 : 70)) {
      const sections = tree.children
        .filter((node) => node.type === "heading" && node.depth === 2)
        .map((node) => textOf(node).trim())
        .filter(Boolean)
        .slice(0, 5);
      if (sections.length > 0) {
        const topics = chinese
          ? `内容包括${sections.join("、")}。`
          : `Topics include ${sections.join(", ")}.`;
        summary = `${summary} ${topics}`.trim();
      }
    }
    const title = publicText(!name ? SITE : name.endsWith(SITE) ? name : `${name} — ${SITE}`);
    const description = summarize(
      publicText(summary || (chinese ? "WeiUI 设计系统文档" : FALLBACK)),
    );
    const alternates = alternatesOf(file?.path, options.languages);
    tree.children.push(metadataNode(title, description, alternates));
    // Attach the same public heading and summary to the rendered article.
    const route = chinese
      ? path
          .slice(path.indexOf("/src/content/") + "/src/content".length)
          .replace(/\/page\.mdx$/, "")
      : alternates?.canonical;
    if (name && route && /^\/(?:zh\/)?docs(?:\/|$)/.test(route)) {
      tree.children.push({
        type: "mdxJsxFlowElement",
        name: "DocStructuredData",
        attributes: Object.entries({ route, headline: publicText(name), description }).map(
          ([name, value]) => ({ type: "mdxJsxAttribute", name, value }),
        ),
        children: [],
      });
    }
  };
}
