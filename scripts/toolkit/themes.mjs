const EXTENSION = "com.wei-dev.weiui";
const genericFamilies = new Set([
  "serif",
  "sans-serif",
  "monospace",
  "cursive",
  "fantasy",
  "system-ui",
  "ui-serif",
  "ui-sans-serif",
  "ui-monospace",
  "ui-rounded",
  "math",
  "fangsong",
]);

function cssName(path) {
  // The DTCG writer encodes dots within token names as underscores.
  return `--wui-${path.map((segment) => segment.replaceAll("_", "\\.")).join("-")}`;
}

function flatten(document) {
  const tokens = new Map();
  function visit(group, path = [], inheritedType) {
    const type = group.$type ?? inheritedType;
    for (const [segment, node] of Object.entries(group)) {
      if (segment.startsWith("$") || !node || typeof node !== "object") continue;
      const tokenPath = [...path, segment];
      if (Object.hasOwn(node, "$value")) {
        const name = tokenPath.join(".");
        tokens.set(name, {
          name,
          group: tokenPath[0],
          css: cssName(tokenPath),
          type: node.$type ?? type ?? null,
          value: node.$value,
          extension: node.$extensions?.[EXTENSION] ?? null,
        });
      } else {
        visit(node, tokenPath, type);
      }
    }
  }
  visit(document);
  return tokens;
}

function literalValue(token) {
  const { value, type, extension } = token;
  if (extension?.css === true && typeof value === "string") {
    return value;
  }
  switch (type) {
    case "color": {
      const { colorSpace, components, alpha } = value;
      if (colorSpace !== "oklch" || !Array.isArray(components) || components.length !== 3)
        return null;
      return `oklch(${components.join(" ")}${alpha === undefined ? "" : ` / ${alpha}`})`;
    }
    case "dimension":
    case "duration":
      return `${value.value}${value.unit}`;
    case "number":
    case "fontWeight":
      return String(value);
    case "cubicBezier":
      return `cubic-bezier(${value.join(", ")})`;
    case "fontFamily": {
      const families = Array.isArray(value) ? value : [value];
      return families
        .map((family) => (genericFamilies.has(family) ? family : JSON.stringify(family)))
        .join(", ");
    }
    default:
      return null;
  }
}

function convert(tokens) {
  const results = new Map();
  function resolve(name, ancestors = new Set()) {
    const token = tokens.get(name);
    if (!token || ancestors.has(name)) return null;
    if (results.has(name)) return results.get(name);
    const result = { ...token, declaration: null, alias: null, fallback: null, reason: null };
    if (typeof token.value === "string") {
      const alias = /^\{([^{}]+)\}$/.exec(token.value);
      if (alias) result.alias = alias[1];
    }

    if (result.alias) {
      const target = resolve(result.alias, new Set([...ancestors, name]));
      if (target?.declaration !== null && target?.declaration !== undefined) {
        result.fallback = target.alias ? target.fallback : target.declaration;
        result.declaration = `var(${target.css}, ${result.fallback})`;
      } else {
        result.reason = `Alias is missing, circular or unmappable: ${result.alias}`;
      }
    } else {
      result.declaration = literalValue(token);
      if (result.declaration === null)
        result.reason = `Unsupported DTCG value ${token.type ?? "without type"}`;
      // CSS text keeps its original var() fallbacks and other expressions verbatim.
      // A font stack contains explicit fallback families in the DTCG value.
      if (token.type === "fontFamily")
        result.fallback = Array.isArray(token.value) ? token.value.slice(1) : [];
    }
    results.set(name, result);
    return result;
  }
  for (const name of tokens.keys()) resolve(name);
  return results;
}

function toStylesheet(scheme, tokens) {
  const declarations = [...tokens.values()]
    .filter((token) => token.declaration !== null)
    .map((token) => `    ${token.css}: ${token.declaration};`);
  return [
    "@layer wui-reset, wui-tokens, wui-theme, wui-base, wui-elements, wui-utilities;",
    "",
    "@layer wui-theme {",
    "  :root {",
    `    color-scheme: ${scheme};`,
    ...declarations,
    "  }",
    "}",
    "",
  ].join("\n");
}

function mappingRows(light, dark) {
  return [...new Set([...light.keys(), ...dark.keys()])].map((name) => {
    const before = light.get(name) ?? null;
    const after = dark.get(name) ?? null;
    let status;
    let reason = null;
    if (before?.reason || after?.reason || !after) {
      status = "unmapped";
      reason = before?.reason ?? after?.reason ?? "Missing from dark scheme";
    } else if (!before) {
      status = "added";
    } else {
      status = JSON.stringify(before) === JSON.stringify(after) ? "unchanged" : "updated";
    }
    const { css, group } = before ?? after;
    return { name, css, group, status, light: before, dark: after, reason };
  });
}

function markdown(mapping) {
  const escapeCell = (s) =>
    String(s ?? "")
      .replaceAll("|", "\\|")
      .replaceAll("\n", " ");
  const summary = Object.entries(mapping.counts)
    .map(([status, count]) => `${status}: ${count}`)
    .join(", ");
  return [
    `# WeiUI theme mapping (${mapping.version})`,
    "",
    "Each JSON and CSS pair is a complete standalone scheme. Load one CSS file on the document root.",
    "Statuses compare the dark scheme against the light scheme. CSS-only extensions retain the original text with no claim of portable typed DTCG support.",
    "",
    summary,
    "",
    "| DTCG path | CSS variable | Status | Light value | Dark value | Note |",
    "| --- | --- | --- | --- | --- | --- |",
    ...mapping.rows.map((row) => {
      const extended = row.light?.extension?.css || row.dark?.extension?.css;
      const note = row.reason ?? (extended ? "CSS-only extension" : "");
      return `| ${escapeCell(row.name)} | \`${row.css}\` | ${row.status} | ${escapeCell(row.light?.declaration)} | ${escapeCell(row.dark?.declaration)} | ${escapeCell(note)} |`;
    }),
    "",
  ].join("\n");
}

export function themes(index, emit) {
  const light = convert(flatten(index.themes.light));
  const dark = convert(flatten(index.themes.dark));
  const rows = mappingRows(light, dark);
  const counts = { added: 0, updated: 0, unchanged: 0, unmapped: 0 };
  for (const { status } of rows) counts[status]++;
  const mapping = {
    schemaVersion: 1,
    version: index.version,
    fingerprint: index.fingerprint,
    comparison: { baseline: "light", target: "dark" },
    counts,
    cssOnlyCount: rows.filter((row) => row.light?.extension?.css || row.dark?.extension?.css)
      .length,
    rows,
  };
  for (const [scheme, tokens] of [
    ["light", light],
    ["dark", dark],
  ]) {
    emit(`themes/${scheme}.json`, index.themes[scheme]);
    emit(`themes/${scheme}.css`, toStylesheet(scheme, tokens));
  }
  emit("themes/mapping.json", mapping);
  emit("themes/mapping.md", markdown(mapping));
  return rows
    .filter((row) => row.status !== "unmapped")
    .map(({ name, css, group }) => ({ name, css, group }));
}
