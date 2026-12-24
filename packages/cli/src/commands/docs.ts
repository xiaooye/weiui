import { componentNames, nearest } from "@weiui/mcp/component-facts";
import { findDoc } from "@weiui/mcp/docs";
import { bundledDocs } from "../docs-source.js";
import { cliPackageName, publicText } from "../package-name.js";

/**
 * `weiui docs [name]`: prints one file of the bundled offline documentation. `name` is a
 * component (any case), `index` (the default), `migration`, `diagnostics` or `tokens`.
 */
export function docsCommand(name = "index"): string {
  const files = bundledDocs();
  const found = findDoc(files, name);
  if (found) return found.text.trimEnd();
  const pages = ["index", "migration", "diagnostics", "tokens"];
  const close = nearest(name, [...componentNames(), ...pages]);
  throw new Error(
    publicText(
      `No documentation for "${name}".${close ? ` Did you mean ${close}?` : ""} Pages: ${pages.join(", ")}; or a component name (npx ${cliPackageName} docs index lists them).`,
    ),
  );
}
