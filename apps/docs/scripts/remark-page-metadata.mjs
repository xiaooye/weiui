// Every MDX page gets a title and a description for crawlers and link previews, from the page
// itself: its `# Heading` and its first paragraph. A page that exports its own `metadata` keeps it.
// The plugin adds `export const metadata = { title, description }` to the page's module, which
// Next.js reads as the page's metadata.
import { publicText } from "@weiui/core/distribution";

const SITE = "WeiUI";
const FALLBACK = "An accessibility-first, layered design system with WCAG AAA enforcement";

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
  const sentence = cut.lastIndexOf(". ");
  if (sentence > limit * 0.5) return cut.slice(0, sentence + 1);
  return `${cut.slice(0, cut.lastIndexOf(" ")).replace(/[,;:(\-–—]$/, "")}…`;
}

const literal = (value) => ({ type: "Literal", value, raw: JSON.stringify(value) });
const property = (name, value) => ({
  type: "Property",
  method: false,
  shorthand: false,
  computed: false,
  kind: "init",
  key: { type: "Identifier", name },
  value: literal(value),
});

/** The `export const metadata` node for a title and a description. */
export function metadataNode(title, description) {
  return {
    type: "mdxjsEsm",
    value: `export const metadata = ${JSON.stringify({ title, description })}`,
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
                  init: {
                    type: "ObjectExpression",
                    properties: [property("title", title), property("description", description)],
                  },
                },
              ],
            },
          },
        ],
      },
    },
  };
}

export default function remarkPageMetadata() {
  return (tree) => {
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
    tree.children.push(metadataNode(title, description));
  };
}
