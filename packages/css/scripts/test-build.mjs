import assert from "node:assert/strict";
import { access, mkdtemp, readdir, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  bundleConfigFile,
  loadManifest,
  normalizeConfig,
  resolveBundlePlan,
  validateConfigFile,
  WeiUIConfigError,
} from "../dist/config.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "..");
const DIST = path.join(ROOT, "dist");
const SRC = path.join(ROOT, "src");
const manifest = await loadManifest(DIST);

assert.equal(manifest.schema, "weiui_css_bundle_manifest_v1");
assert.deepEqual(manifest.layer_order, [
  "wui-reset",
  "wui-tokens",
  "wui-theme",
  "wui-base",
  "wui-elements",
  "wui-utilities",
]);
assert.ok(manifest.fragments.length > 20, "expected broad fragment manifest");

const indexSource = await readFile(path.join(SRC, "index.css"), "utf8");
const indexImports = [...indexSource.matchAll(/@import\s+["']\.\/([^"']+)["'];/g)].map(
  (match) => match[1],
);
assert.deepEqual(
  manifest.fragments.map((fragment) => fragment.path),
  indexImports,
  "manifest must preserve canonical index import order",
);
for (const fragment of manifest.fragments) await access(path.join(DIST, fragment.path));

const allPlan = resolveBundlePlan(
  {
    schema: "weiui_css_config_v1",
    foundation: true,
    a11y: ["*"],
    elements: ["*"],
    utilities: ["*"],
    output: "full.generated.css",
  },
  manifest,
);
assert.equal(
  allPlan.fragments.length,
  manifest.fragments.length,
  "wildcard config must cover the full manifest",
);

assert.throws(
  () => normalizeConfig({ schema: "weiui_css_config_v1", elements: [], surprise: true }),
  (error) => error instanceof WeiUIConfigError && error.code === "invalid_config",
);
assert.throws(
  () =>
    resolveBundlePlan(
      { schema: "weiui_css_config_v1", elements: ["definitely-not-a-component"] },
      manifest,
    ),
  (error) => error instanceof WeiUIConfigError && error.code === "unknown_selection",
);

// The AI bundle: built apart, every fragment it imports built too, styled on attributes only (D19).
const aiCss = await readFile(path.join(DIST, "ai.css"), "utf8");
const aiImports = [
  ...(await readFile(path.join(SRC, "ai.css"), "utf8")).matchAll(
    /@import\s+["']\.\/([^"']+)["'];/g,
  ),
].map((match) => match[1]);
assert.equal(aiImports.length, 19, "ai.css imports the announcer and the 18 AI components");
for (const relative of aiImports) {
  assert.match(relative, /^elements\/ai-[a-z-]+\.css$/);
  await access(path.join(DIST, relative));
}
assert.ok(
  aiCss.trimStart().startsWith("@layer wui-reset, wui-tokens"),
  "ai.css declares the layer order first",
);
assert.ok(aiCss.includes('[data-wui-component="announcer"][data-part]'));
assert.doesNotMatch(
  aiCss.replace(/\/\*[\s\S]*?\*\//g, ""),
  /(?:^|[\s,>+~(])\.[A-Za-z_-]/m,
  "AI CSS selects on data attributes, never on a class",
);
assert.ok(
  !manifest.fragments.some((fragment) => fragment.path.startsWith("elements/ai-")),
  "weiui.css and its manifest hold none of the AI components",
);

const temp = await mkdtemp(path.join(os.tmpdir(), "weiui-css-config-"));
try {
  const configPath = path.join(temp, "weiui-css.config.json");
  const configA = {
    schema: "weiui_css_config_v1",
    foundation: true,
    a11y: ["sr-only", "focus", "motion", "focus"],
    elements: ["card", "button-group", "card"],
    utilities: [],
    output: "styles/weiui.generated.css",
  };
  const configB = {
    schema: "weiui_css_config_v1",
    foundation: true,
    a11y: ["motion", "focus", "sr-only"],
    elements: ["button-group", "card"],
    utilities: [],
    output: "styles/weiui.generated.css",
  };

  await writeFile(configPath, JSON.stringify(configA), "utf8");
  const validationA = await validateConfigFile(configPath, { distDir: DIST });
  const resultA = await bundleConfigFile(configPath, { distDir: DIST });
  const cssA = await readFile(path.join(temp, "styles/weiui.generated.css"), "utf8");

  assert.equal(resultA.runtime_javascript_required, false);
  assert.ok(cssA.includes(".wui-card"));
  assert.ok(cssA.includes(".wui-button-group"));
  assert.ok(
    cssA.includes(".wui-button"),
    "button-group dependency closure should include button CSS",
  );
  assert.ok(!cssA.includes(".wui-dialog"), "minimal bundle must not include unselected dialog CSS");
  assert.ok(
    validationA.dependency_added_elements.includes("button"),
    "button must be inferred as a dependency of button-group",
  );
  assert.ok(cssA.includes(`config-fingerprint: ${resultA.config_fingerprint}`));

  await writeFile(configPath, JSON.stringify(configB), "utf8");
  const resultB = await bundleConfigFile(configPath, { distDir: DIST });
  const cssB = await readFile(path.join(temp, "styles/weiui.generated.css"), "utf8");
  assert.equal(
    resultA.config_fingerprint,
    resultB.config_fingerprint,
    "duplicate/order-only differences must normalize identically",
  );
  assert.equal(cssA, cssB, "normalized-equivalent configs must emit byte-identical CSS");

  await writeFile(configPath, JSON.stringify({ ...configB, output: "../escape.css" }), "utf8");
  await assert.rejects(
    () => validateConfigFile(configPath, { distDir: DIST }),
    (error) => error instanceof WeiUIConfigError && error.code === "invalid_output",
  );
} finally {
  await rm(temp, { recursive: true, force: true });
}

/*
 * Accessibility rules held on the sources themselves (docs/design/wcag.md).
 *
 * WCAG 2.3.1: nothing flashes more than three times in a second. Every `animation` shorthand is
 * read with its keyframes: a cycle with n stops changes direction at most ceil((n - 1) / 2) times,
 * and that many per cycle time must stay at or under three a second (see `flashing`). The
 * longhands `animation-iteration-count` and `animation-duration` are not read: a repeat must be
 * written in the shorthand, which the second assertion below holds.
 *
 * WCAG 1.3.4: no style depends on the device's orientation.
 */
const stylesheets = [];
const collect = async (folder) => {
  for (const entry of await readdir(folder, { withFileTypes: true })) {
    const file = path.join(folder, entry.name);
    if (entry.isDirectory()) await collect(file);
    else if (entry.name.endsWith(".css")) stylesheets.push([file, await readFile(file, "utf8")]);
  }
};
await collect(SRC);

/** The number of stops each `@keyframes` in `css` has, by name. */
const keyframeStops = (css) => {
  const stops = new Map();
  for (const match of css.matchAll(/@keyframes\s+([\w-]+)\s*\{((?:[^{}]|\{[^{}]*\})*)\}/g)) {
    const selectors = [...match[2].matchAll(/([^{}]+)\{[^{}]*\}/g)].flatMap((block) =>
      block[1].split(",").map((selector) => selector.trim()),
    );
    stops.set(match[1], new Set(selectors).size);
  }
  return stops;
};

/**
 * Each `animation` in `css` that could flash more than three times in a second. One that runs
 * once with at most seven stops changes direction three times at most, whatever its duration; any
 * other needs its duration written as a time, to be read here.
 */
const flashing = (css, stops) => {
  const found = [];
  for (const match of css.matchAll(/animation\s*:\s*([^;}]+)[;}]/g)) {
    const value = match[1];
    const count = /\binfinite\b/.test(value)
      ? Number.POSITIVE_INFINITY
      : Number(/(?:^|\s)(\d+(?:\.\d+)?)(?=\s|$)/.exec(value)?.[1] ?? 1);
    const name = value.split(/\s+/).find((word) => stops.has(word));
    const flashes = Math.ceil(((name === undefined ? 2 : stops.get(name)) - 1) / 2);
    if (count <= 1 && flashes <= 3) continue;
    const time = /(?:^|\s)(\d*\.?\d+)(ms|s)\b/.exec(value);
    if (time === null) {
      found.push(`${value.trim()}: this animation needs its duration written as a time`);
      continue;
    }
    const seconds = Number(time[1]) / (time[2] === "ms" ? 1000 : 1);
    if (flashes / seconds > 3)
      found.push(`${value.trim()}: ${flashes} change(s) every ${seconds}s is over three a second`);
  }
  return found;
};

const everyStop = keyframeStops(stylesheets.map(([, css]) => css).join("\n"));
assert.ok(everyStop.size > 0, "expected to read WeiUI's keyframes");
for (const [file, css] of stylesheets) {
  assert.deepEqual(
    flashing(css, everyStop),
    [],
    `${path.relative(ROOT, file)}: WCAG 2.3.1, nothing flashes more than three times a second`,
  );
  assert.ok(
    !/animation-iteration-count\s*:/.test(css),
    `${path.relative(ROOT, file)}: write a repeating animation with the shorthand, so that its rate is checked`,
  );
  assert.ok(
    !/@media[^{]*\borientation\b/.test(css),
    `${path.relative(ROOT, file)}: WCAG 1.3.4, no style may depend on the device's orientation`,
  );
}
// The checks find what they look for: a caret blinking eight times a second, a locked layout.
const strobe = "@keyframes strobe { 0% { opacity: 1 } 50% { opacity: 0 } 100% { opacity: 1 } }";
assert.equal(
  flashing(".x { animation: strobe 0.125s linear infinite; }", keyframeStops(strobe)).length,
  1,
);
assert.equal(
  flashing(".x { animation: strobe var(--fast) infinite; }", keyframeStops(strobe)).length,
  1,
);
assert.equal(
  flashing(".x { animation: strobe 1s linear infinite; }", keyframeStops(strobe)).length,
  0,
);
assert.ok(
  /@media[^{]*\borientation\b/.test("@media (orientation: portrait) { .x { rotate: 90deg } }"),
);

console.log(
  JSON.stringify({
    schema: "weiui_css_config_test_v1",
    status: "pass",
    fragments: manifest.fragments.length,
  }),
);
