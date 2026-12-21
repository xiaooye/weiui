import { readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

// Only finite design axes count. State, layout options and arbitrary dimensions stay in the inventory.
export function designAxes({ variants, props }) {
  const axes = new Map(Object.entries(variants).map(([key, map]) => [key, Object.keys(map)]));
  for (const { name, type } of props) {
    if (!axes.has(name) && !["variant", "size", "color"].includes(name)) continue;
    const literals = type.split(/\s*\|\s*/);
    if (literals.every((value) => /^"[^"]+"$/.test(value))) {
      axes.set(name, [
        ...new Set([...(axes.get(name) ?? []), ...literals.map((s) => s.slice(1, -1))]),
      ]);
    }
  }
  return Object.fromEntries([...axes].filter(([, values]) => values.length));
}

const stateProps = new Set(
  "active activeStep attachmentsPending checked collapsed disabled error expanded indeterminate invalid loading loadingHistory open progress readOnly redacted retrying selected selectedIds status streaming validating value visible".split(
    " ",
  ),
);

function designPart({ name, root, slots, variants, props }) {
  const axes = designAxes({ variants, props });
  const lengths = Object.values(axes).map((values) => values.length);
  return {
    name,
    root,
    slots,
    axes,
    variants,
    combinations: lengths.length ? lengths.reduce((product, length) => product * length) : 0,
    states: props.filter((p) => stateProps.has(p.name)).map((p) => p.name),
    constraints: props.map(({ name, type, required, description }) => ({
      name,
      type,
      required,
      description,
    })),
  };
}

// Match shipped files, including shared styles. References are file-level, not selector-level.
const shared = new Map([
  ["AvatarGroup", "avatar"],
  ["Textarea", "input"],
  ["SidebarSubMenu", "sidebar"],
  ["Toaster", "toast"],
  ["ProgressBar", "progress"],
  ["RadioGroup", "radio"],
]);

function elementStyles(refs) {
  const dir = resolve("packages/ui/dist/ui/css/elements");
  const files = new Map();
  for (const file of readdirSync(dir)) {
    if (!file.endsWith(".css")) continue;
    const key = file.replace(/^ai-/, "").replaceAll("-", "").slice(0, -4);
    const css = readFileSync(resolve(dir, file), "utf8");
    const declarations = css.replace(/\/\*[\s\S]*?\*\//g, "");
    const uses = new Set(
      Array.from(declarations.matchAll(/var\(\s*(--wui-[\w.\\-]+)/g), (m) => m[1]),
    );
    files.set(key, { file, css, themeRefs: refs.filter((ref) => uses.has(ref.css)) });
  }
  return files;
}

function designEntry({ id, name, category, status, description, parts, gaps, anatomy }, styles) {
  const sheet = styles.get(shared.get(name) ?? name.toLowerCase());
  const entries = parts.map(designPart);
  const manual = [...gaps];
  if (!sheet) manual.push("No matched element stylesheet. Inspect composition or utility classes.");
  else if (!sheet.themeRefs.length)
    manual.push("No direct mapped token in this stylesheet. Check inherited styles.");
  for (const part of entries) {
    const size = part.constraints.find((prop) => prop.name === "size");
    if (size && !part.axes.size)
      manual.push(
        part.name + ".size uses " + size.type + ". Choose representative dimensions manually.",
      );
  }
  return {
    id,
    name,
    category,
    status,
    description,
    anatomy,
    parts: entries,
    combinations: entries.reduce((total, p) => total + p.combinations, 0),
    stylesheet: sheet?.file ?? null,
    themeRefs: sheet?.themeRefs ?? [],
    manual,
  };
}

function htmlEscape(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function tags(values) {
  return values.map((v) => "<code>" + htmlEscape(v) + "</code>").join(" ") || "—";
}

function partMarkup(part) {
  const axes = Object.entries(part.axes)
    .map(([key, values]) => `<dt>${htmlEscape(key)}</dt><dd>${tags(values)}</dd>`)
    .join("");
  const props = part.constraints
    .map(
      ({ name, type, required, description }) =>
        `<li><b>${htmlEscape(name)}</b> ${required ? "required" : "optional"} · <code>${htmlEscape(type)}</code>
    ${htmlEscape(description ?? "")}</li>`,
    )
    .join("");
  return `<section>
    <h3>${htmlEscape(part.name)} <small>${part.root ? "Root · " : ""}${part.combinations} combinations</small></h3>
    <dl>${axes || "<dt>Design axes</dt><dd>None declared</dd>"}
    <dt>State props</dt><dd>${tags(part.states)}</dd>
    <dt>Slots</dt><dd>${tags(part.slots)}</dd></dl>
    ${props ? `<details><summary>Prop constraints (${part.constraints.length})</summary><ul>${props}</ul></details>` : ""}
  </section>`;
}

function componentMarkup(entry) {
  const { name, id, description, category, parts, combinations, stylesheet, manual, themeRefs } =
    entry;
  const tokens = themeRefs
    .map(({ name, css }) => `<li>${htmlEscape(name)} <code>${htmlEscape(css)}</code></li>`)
    .join("");
  const gaps = manual.map((gap) => `<li>${htmlEscape(gap)}</li>`).join("");
  return `<article id="${htmlEscape(id)}" data-manual="${manual.length > 0}">
    <details${name === "Button" ? " open" : ""}>
      <summary><strong>${htmlEscape(name)}</strong> <small>${htmlEscape(category)} · ${parts.length} parts · ${combinations} combinations${gaps ? " · Manual review" : ""}</small></summary>
      <p>${htmlEscape(description ?? "")} <code>${htmlEscape(id)}</code></p>
      ${parts.map(partMarkup).join("")}
      ${stylesheet ? `<details><summary>Theme references (${themeRefs.length}) · ${htmlEscape(stylesheet)}</summary><ul>${tokens}</ul></details>` : ""}
      ${gaps ? `<aside><b>Manual review</b><ul>${gaps}</ul></aside>` : ""}
    </details>
  </article>`;
}

function specimen({ parts, stylesheet }) {
  const { axes, variants } = parts.find((part) => part.root);
  const treatments = axes.variant.map(
    (variant) =>
      `<button type="button" class="wui-button ${htmlEscape(variants.variant[variant])}">${htmlEscape(variant)}</button>`,
  );
  const sizes = axes.size.map((size) => {
    const modifier = size === "md" ? "" : "wui-button--" + size;
    const label = size === "icon" ? 'aria-label="Add">+' : ">" + htmlEscape(size);
    return `<button type="button" class="wui-button wui-button--solid ${htmlEscape(modifier)}" ${label}</button>`;
  });
  return `<figure>
    <figcaption><strong>Button</strong> <small>Static CSS samples · ${htmlEscape(stylesheet)}</small></figcaption>
    <p>Variants · ${tags(axes.variant)}</p><div class="samples" inert>${treatments.join("")}</div>
    <p>Sizes · ${tags(axes.size)} · disabled</p>
    <div class="samples" inert>${sizes.join("")}<button type="button" class="wui-button wui-button--solid" disabled data-disabled>Disabled</button></div>
  </figure>`;
}

const styles = `
*{box-sizing:border-box}
body{margin:0 auto;padding:clamp(16px,4vw,48px);max-width:1080px;overflow-wrap:anywhere;
  color:var(--wui-color-foreground);background:var(--wui-color-background);
  font:1rem/1.55 var(--wui-font-family-sans,system-ui);--accent:var(--wui-color-primary-text);
  --line:color-mix(in srgb,currentColor 20%,transparent);--wash:color-mix(in srgb,var(--accent) 6%,transparent)}
h1{font-size:clamp(2rem,6vw,3.8rem);line-height:1.12;letter-spacing:-.045em;margin:12px 0}
h2{margin:28px 0 8px}h3{font-size:1.02rem;margin-bottom:8px}p,dl{margin:8px 0}
a,summary,output,small{color:var(--accent)}small{font-size:.9rem;font-weight:500}
header,nav,.samples,form{display:flex;align-items:center;flex-wrap:wrap;gap:12px}
header{justify-content:space-between}
nav a,summary,label{cursor:pointer;display:inline-flex;align-items:center;gap:8px;min-height:44px}
summary{display:list-item;padding:10px 0}summary strong{display:inline-block;min-width:min(15rem,100%);color:var(--wui-color-foreground)}
:focus-visible{outline:3px solid var(--accent);outline-offset:3px}
figure,aside,form{margin:18px 0;padding:clamp(12px,3vw,24px);border-radius:14px;background:var(--wash)}
figure{background:transparent;border:1px solid var(--line)}figcaption strong{font-size:1.35rem}
.samples{margin-top:12px;gap:14px}.samples+p{margin-top:24px}
input,select{border:1px solid currentColor;color:inherit;background:var(--wui-color-background);font:inherit;border-radius:8px;min-height:44px;padding:6px 10px}
input[type=search]{flex:1;min-width:min(100%,15rem)}
article,section{border-top:1px solid var(--line);padding:4px 0}section{margin-left:2%}
dl{display:grid;grid-template-columns:minmax(6em,18%) 1fr;gap:7px}dd{margin:0;min-width:0}
code{white-space:normal;background:var(--wash);padding:1px 5px;border-radius:4px}
ul{padding-left:20px}li+li{margin-top:6px}
@media(max-width:620px){summary small,figcaption small{display:block}dl{display:block}dt{margin-top:8px;font-weight:600}}
`;

function page({ components, package: pkg, version, counts, counting }) {
  const button = components.find((component) => component.name === "Button");
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>WeiUI · Component atlas</title>
<link rel="stylesheet" href="themes/light.css" id="theme">
${button ? '<link rel="stylesheet" href="atlas-button.css">' : ""}
<style>${styles}</style></head>
<body><header><b>${htmlEscape(pkg)} / ${htmlEscape(version)}</b>
<nav aria-label="Resources"><a href="atlas.json">Manifest</a><a href="themes/mapping.md">Token map</a>
<label>Theme <select id="scheme"><option value="light">Light</option><option value="dark">Dark</option></select></label></nav></header>
<main><h1>Component atlas</h1>
<p>${counts.components} components · ${counts.parts} parts · ${counts.combinations} theoretical combinations · ${counts.manual} components to review</p>
${button ? specimen(button) : ""}
<h2>Design inventory</h2>
<p>${htmlEscape(counting)} State props identify common public controls. Shared stylesheets list their direct token references across all selectors.</p>
<form role="search"><label for="query">Search</label>
<input type="search" id="query" placeholder="Component, prop, slot or token">
<label><input type="checkbox" id="manual">Manual review</label>
<output id="results" aria-live="polite">${counts.components} found</output></form>
${components.map(componentMarkup).join("")}</main>
<script>
const scheme = document.getElementById("scheme");
function selectTheme() {
  document.getElementById("theme").href = scheme.value === "dark" ? "themes/dark.css" : "themes/light.css";
}
scheme.addEventListener("change", selectTheme);
selectTheme();
const query = document.getElementById("query");
const manual = document.getElementById("manual");
const inventory = Array.from(document.querySelectorAll("article"), item => [item, item.textContent.toLowerCase()]);
function search() {
  const terms = query.value.toLowerCase().trim().split(/\\s+/);
  let count = 0;
  for (const [item, text] of inventory) {
    item.hidden = (manual.checked && item.dataset.manual !== "true") || !terms.every(term => text.includes(term));
    if (!item.hidden) count++;
  }
  document.getElementById("results").textContent = count + " found";
}
const form = query.form;
form.addEventListener("input", search);
form.addEventListener("submit", event => event.preventDefault());
search();
</script></body></html>
`;
}

export function atlas(index, emit, refs, name) {
  const stylesByName = elementStyles(refs);
  const components = index.components
    .filter((component) => !name || component.name === name)
    .map((component) => designEntry(component, stylesByName));
  if (!components.length) throw new Error("No matching atlas components");
  if (components.some((component) => component.name === "Button")) {
    emit("atlas-button.css", stylesByName.get("button").css);
  }
  const manifest = {
    schemaVersion: 1,
    package: index.package,
    version: index.version,
    fingerprint: index.fingerprint,
    counting:
      "Counts multiply distinct values of declared variant axes and finite variant, size and color props within each part, then sum across parts. Parts without axes contribute zero. Review combinations for compatibility and visual differences.",
    counts: {
      components: components.length,
      parts: components.reduce((total, entry) => total + entry.parts.length, 0),
      combinations: components.reduce((total, entry) => total + entry.combinations, 0),
      manual: components.filter((entry) => entry.manual.length).length,
    },
    components,
  };
  emit("atlas.json", manifest);
  emit("atlas.html", page(manifest));
  return manifest;
}
