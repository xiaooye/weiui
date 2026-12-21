let light: Record<string, string> | undefined;
/** The light theme's colour tokens, for a light design on a dark page: the page's `:root` values
 * of every token its `.dark` rule changes. */
export function lightTokens(): Record<string, string> {
  if (light) return light;
  const root = new Map<string, string>();
  const dark = new Set<string>();
  const visit = (list: CSSRuleList) => {
    for (const rule of list) {
      if (rule instanceof CSSStyleRule) {
        const target =
          rule.selectorText === ":root" ? "root" : rule.selectorText === ".dark" ? "dark" : "";
        if (target)
          for (const name of rule.style) {
            if (!name.startsWith("--")) continue;
            if (target === "root") root.set(name, rule.style.getPropertyValue(name));
            else dark.add(name);
          }
      }
      if ("cssRules" in rule && rule.cssRules instanceof CSSRuleList) visit(rule.cssRules);
    }
  };
  for (const sheet of document.styleSheets) {
    try {
      visit(sheet.cssRules);
    } catch {
      // A sheet from another origin cannot be read; the page's own tokens are not in one.
    }
  }
  light = Object.fromEntries(
    [...dark].filter((name) => root.has(name)).map((name) => [name, root.get(name) as string]),
  );
  return light;
}
