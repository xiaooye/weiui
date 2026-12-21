// The docs build's public-name step. Pages are written with the internal unit names
// (`@weiui/react`), which the docs app itself imports and its tests type-check; what a reader sees
// (prose, inline code, code blocks, the `code` strings handed to previews) shows the published
// ones (`@wx-dev/ui/react`, `pnpm add @wx-dev/ui`), from `@weiui/core/distribution`. A page's own
// `import` statements and expressions are code the site runs: they are left alone.
import { publicText } from "@weiui/core/distribution";

/** String literals and template parts of an estree expression (a `code={`…`}` prop). */
function rewriteEstree(node) {
  if (node === null || typeof node !== "object") return;
  if (Array.isArray(node)) {
    for (const item of node) rewriteEstree(item);
    return;
  }
  if (node.type === "Literal" && typeof node.value === "string") {
    node.value = publicText(node.value);
    node.raw = JSON.stringify(node.value);
  } else if (node.type === "TemplateElement") {
    node.value.cooked = publicText(node.value.cooked ?? "");
    node.value.raw = publicText(node.value.raw);
  }
  for (const [key, value] of Object.entries(node))
    if (key !== "loc" && key !== "range" && key !== "position") rewriteEstree(value);
}

/** Attributes whose value is a package for the component to turn into an install command. */
const PACKAGE_ATTRIBUTES = new Set(["command"]);

function visit(node) {
  if (
    node.type === "mdxjsEsm" ||
    node.type === "mdxFlowExpression" ||
    node.type === "mdxTextExpression"
  )
    return;
  if (node.type === "text" || node.type === "inlineCode" || node.type === "code")
    node.value = publicText(node.value);
  if (node.type === "mdxJsxFlowElement" || node.type === "mdxJsxTextElement")
    for (const attribute of node.attributes ?? []) {
      if (attribute.type !== "mdxJsxAttribute" || PACKAGE_ATTRIBUTES.has(attribute.name)) continue;
      if (typeof attribute.value === "string") attribute.value = publicText(attribute.value);
      else if (
        attribute.value?.type === "mdxJsxAttributeValueExpression" &&
        attribute.name === "code"
      ) {
        attribute.value.value = publicText(attribute.value.value);
        rewriteEstree(attribute.value.data?.estree);
      }
    }
  for (const child of node.children ?? []) visit(child);
}

export default function remarkPublicNames() {
  return (tree) => visit(tree);
}
