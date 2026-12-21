// Server safety of the published package, from its packed tarball installed in a scratch project:
//
// - every JavaScript subpath imports in Node without touching `window`, `document` or
//   `customElements` (the integration subpaths with their optional peers installed)
// - the React, Vue and Svelte fixtures render to HTML on the server, bundled as their frameworks'
//   server builds bundle them
import { spawnSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { consumer, root } from "./lib/assembled.mjs";
import { bundle, placeFixture } from "./lib/bundle.mjs";

const { publicText, packageName } = await import(
  pathToFileURL(join(root, "packages", "core", "dist", "distribution.js")).href
);
const fixtures = join(root, "fixtures", "runtimes");
const project = consumer({ name: "ssr" });
const problems = [];

// ── import safety ─────────────────────────────────────────────────────────────────────────────
// Svelte subpaths ship `.svelte` sources for the consumer's compiler: the Svelte render covers them.
const { exports } = JSON.parse(
  readFileSync(join(project.nodeModules, packageName, "package.json"), "utf8"),
);
const subpaths = project.main.subpaths.filter(
  (key) =>
    !key.includes("*") &&
    !/\.(?:css|json|swift|kt|xaml)$/.test(key) &&
    key !== "./css" &&
    !(typeof exports[key] === "object" && "svelte" in exports[key]),
);
const probe = join(project.dir, "import-all.mjs");
writeFileSync(
  probe,
  `const keys = ["window", "document", "customElements"];
const before = Object.fromEntries(keys.map((key) => [key, globalThis[key]]));
const failures = [];
for (const subpath of ${JSON.stringify(subpaths.map((key) => `${packageName}${key.slice(1)}`))}) {
  try {
    await import(subpath);
  } catch (error) {
    failures.push(\`\${subpath}: \${String(error?.message ?? error).split("\\n")[0]}\`);
  }
  for (const key of keys)
    if (globalThis[key] !== before[key]) failures.push(\`\${subpath} changed globalThis.\${key}\`);
}
console.log(JSON.stringify(failures));
`,
);
const imported = spawnSync(process.execPath, [probe], { cwd: project.dir, encoding: "utf8" });
try {
  problems.push(...JSON.parse(imported.stdout.trim().split("\n").pop()));
} catch {
  problems.push(`importing every subpath crashed: ${imported.stderr.trim().split("\n")[0]}`);
}

// ── server rendering ──────────────────────────────────────────────────────────────────────────
const renders = {
  react: {
    fixture: ["react", "main.tsx", "app.tsx"],
    entry: `import { renderToString } from "react-dom/server";
import { createElement } from "react";
import App from "./app.tsx";
console.log(renderToString(createElement(App)));
`,
  },
  vue: {
    fixture: ["vue", "main.vue", "App.vue"],
    entry: `import { createSSRApp } from "vue";
import { renderToString } from "vue/server-renderer";
import App from "./App.vue";
console.log(await renderToString(createSSRApp(App)));
`,
  },
  svelte: {
    fixture: ["svelte", "main.svelte", "App.svelte"],
    entry: `import { render } from "svelte/server";
import App from "./App.svelte";
console.log(render(App).body);
`,
  },
};
const rendered = [];
for (const [runtime, { fixture, entry }] of Object.entries(renders)) {
  await placeFixture(project, join(fixtures, fixture[0], fixture[1]), fixture[2], publicText);
  const entryFile = join(project.dir, `ssr-${runtime}.ts`);
  writeFileSync(entryFile, entry);
  try {
    const { outfile } = await bundle(project, entryFile, {
      server: true,
      outfile: join(project.dir, "out", `ssr-${runtime}.mjs`),
    });
    const run = spawnSync(process.execPath, [outfile], { cwd: project.dir, encoding: "utf8" });
    const html = run.stdout.trim();
    if (run.status !== 0 || !/Save/.test(html) || !/<button\b/.test(html))
      problems.push(
        `${runtime}: server render failed: ${(run.stderr || html).trim().split("\n")[0]}`,
      );
    else rendered.push(runtime);
  } catch (error) {
    problems.push(
      `${runtime}: server bundle failed: ${error.message.split("\n").slice(0, 3).join(" ")}`,
    );
  }
}

if (problems.length > 0) {
  console.error(`Server safety:\n  ${problems.join("\n  ")}`);
  process.exit(1);
}
console.log(
  `Server safety: ${subpaths.length} subpaths import in Node; ${rendered.join(", ")} render on the server: OK`,
);
