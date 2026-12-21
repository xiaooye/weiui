import type { FlatToken } from "./types";

export const CASCADE_LAYER_ORDER =
  "@layer wui-reset, wui-tokens, wui-theme, wui-base, wui-elements, wui-utilities;";

export function pathToCssVar(path: string[]): string {
  const name = path.join("-").replace(/[\\.]/g, "\\$&");
  return `--wui-${name}`;
}

/**
 * The scheme each theme selector declares, so that what the browser draws itself (form fields,
 * scrollbars, the canvas) follows the theme wherever it is switched: the page, or a subtree.
 */
export const COLOR_SCHEME = {
  light: "  :root {\n    color-scheme: light;",
  dark: "  .dark {\n    color-scheme: dark;",
};

export function generateCss(tokens: FlatToken[]): string {
  const lines: string[] = [CASCADE_LAYER_ORDER, "", "@layer wui-tokens {", COLOR_SCHEME.light];
  for (const { path, token } of tokens) {
    lines.push(`    ${pathToCssVar(path)}: ${token.$value};`);
  }
  lines.push("  }");
  lines.push("}");
  lines.push("");
  return lines.join("\n");
}

export function generateDarkCss(tokens: FlatToken[]): string {
  const lines: string[] = ["@layer wui-tokens {", COLOR_SCHEME.dark];
  for (const { path, token } of tokens) {
    lines.push(`    ${pathToCssVar(path)}: ${token.$value};`);
  }
  lines.push("  }");
  lines.push("}");
  lines.push("");
  return lines.join("\n");
}
