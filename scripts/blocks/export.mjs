// Source distribution for local apps. Never overwrite a consumer's edits.
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import {
  exportCode,
  renderPlan,
  templateDocument,
} from "../../packages/composer-engine/dist/index.js";

import { componentRegistry } from "../../packages/ui/dist/ui/core/registry.js";
import { conversation } from "./conversation.mjs";
import { dashboard } from "./dashboard.mjs";
import { settings } from "./settings.mjs";

const read = (file) => readFileSync(new URL(file, import.meta.url), "utf8");
const runtimes = {
  react: {
    file: "Block.tsx",
    deps: { react: "19.3.1", "react-dom": "19.3.1", "@floating-ui/react": "0.27.20" },
    start:
      'import React from "react";\nimport {createRoot} from "react-dom/client";\nimport {flushSync} from "react-dom";\nconst app=createRoot(root);\nflushSync(()=>app.render(React.createElement(Block)));',
  },
  vue: {
    file: "Block.vue",
    deps: { vue: "3.5.47" },
    plugin: { "@vitejs/plugin-vue": "6.1.1" },
    config: 'import vue from "@vitejs/plugin-vue";\nexport default {plugins:[vue()]};',
    start: 'import {createApp} from "vue";\ncreateApp(Block).mount(root);',
  },
  svelte: {
    file: "Block.svelte",
    deps: { svelte: "5.60.2" },
    plugin: { "@sveltejs/vite-plugin-svelte": "7.3.3" },
    config:
      'import {svelte} from "@sveltejs/vite-plugin-svelte";\nexport default {plugins:[svelte()]};',
    start: 'import {mount} from "svelte";\nmount(Block,{target:root});',
  },
  elements: { deps: {} },
};

function localized(runtime, file, files) {
  const pack = 'import {zhCN} from "@wx-dev/ui/core/locales/zh-CN";';
  const imports =
    pack +
    '\nimport {WeiUIProvider} from "@wx-dev/ui/' +
    runtime +
    '";\nimport View from "./' +
    file +
    '";';
  const wrapper = {
    react:
      imports +
      "\nexport default function App(){return <WeiUIProvider {...zhCN}><View /></WeiUIProvider>}\n",
    vue:
      "<script setup>\n" +
      imports +
      '\n</script>\n<template><WeiUIProvider v-bind="zhCN"><View /></WeiUIProvider></template>\n',
    svelte:
      "<script>\n" + imports + "\n</script>\n<WeiUIProvider {...zhCN}><View /></WeiUIProvider>\n",
  };
  const app = file.replace("Block", "App");
  files[app] = wrapper[runtime];
  return app;
}

function login(locale) {
  const tree = renderPlan(templateDocument("login", locale));
  function prepare(node) {
    if (typeof node === "string") return;
    if (node.family === "Input") {
      delete node.props["aria-label"];
      delete node.props.revealable;
      node.props.purpose = node.props.type === "password" ? "current-password" : "email";
    }
    if (node.export === "Heading") node.props.level = 1;
    if (node.family === "Link") node.props.href = "#recovery";
    node.children.forEach(prepare);
  }
  prepare(tree);
  return { tree, title: locale === "zh" ? "登录" : "Sign in", form: true, behavior: "form.js" };
}

const definitions = { login, settings, dashboard, conversation };
export const frameworks = Object.keys(runtimes);
export const blocks = Object.keys(definitions);
export const locales = ["en", "zh"];
export const limits = Object.fromEntries(
  componentRegistry
    .filter((c) => ["DataTable", "Chart"].includes(c.name))
    .map((c) => [
      c.name,
      {
        runtimes: frameworks.filter((f) => c.frameworks[f]),
        entry: c.name === "Chart" ? "@wx-dev/ui/react/chart" : "@wx-dev/ui/react/data-table",
        template: false,
      },
    ]),
);

function dependencies(tree) {
  const names = new Set();
  function visit(node) {
    if (typeof node === "string") return;
    names.add(node.family);
    node.children.forEach(visit);
    for (const values of Object.values(node.slots ?? {})) values.forEach(visit);
  }
  visit(tree);
  return [...names].sort();
}

export function project(name, runtime, locale) {
  if (
    !Object.hasOwn(definitions, name) ||
    !Object.hasOwn(runtimes, runtime) ||
    !locales.includes(locale)
  )
    throw new Error("Unknown block, framework or locale");
  const block = definitions[name](locale);
  const adapter = runtimes[runtime];
  // Supplying the native label slot makes Elements print the named control
  // before upgrade. Without it, the element creates an unnamed input.
  function nativeLabels(node) {
    if (typeof node === "string") return;
    if (["Checkbox", "Switch"].includes(node.family) && node.props.label && !node.children.length) {
      node.children.push(node.props.label);
      delete node.props.label;
    }
    node.children.forEach(nativeLabels);
  }
  if (runtime === "elements") nativeLabels(block.tree);
  const code = exportCode(block.tree, runtime);
  const dist = "../../packages/ui/dist/";
  const pkg = JSON.parse(read(`${dist}tarballs/index.json`)).find((entry) => entry.role === "main");
  const bytes = readFileSync(new URL(dist + pkg.tarball, import.meta.url));
  const manifest = {
    name: `weiui-${name}-${runtime}`,
    private: true,
    type: "module",
    scripts: { dev: "vite", build: "vite build", preview: "vite preview" },
    dependencies: { [pkg.name]: "file:./ui.tgz", ...adapter.deps },
    devDependencies: { vite: "8.4.1", ...adapter.plugin },
  };
  const record = {
    name,
    runtime,
    locale,
    components: dependencies(block.tree),
    integration: block.integration,
    version: pkg.version,
    sha256: createHash("sha256").update(bytes).digest("hex"),
  };
  const json = (value) => `${JSON.stringify(value, null, 2)}\n`;
  const files = {
    "ui.tgz": bytes,
    "package.json": json(manifest),
    "block.json": json(record),
    "style.css": read("style.css"),
    "behavior.js": read(block.behavior),
  };
  if (name === "dashboard" || name === "settings" || block.ai)
    files["style.css"] += read(`${name}.css`);
  if (adapter.config) files["vite.config.js"] = `${adapter.config}\n`;
  let markup = "";
  let start = "";
  const translate = block.ai && locale === "zh";
  if (adapter.file) {
    files[adapter.file] = code;
    const entry = translate ? localized(runtime, adapter.file, files) : adapter.file;
    start = `import Block from "./${entry}";\n${adapter.start}`;
  } else {
    if (translate)
      start =
        'import {zhCN} from "@wx-dev/ui/core/locales/zh-CN";\nimport {connectAiStrings} from "@wx-dev/ui/elements/ai";\nconnectAiStrings(root,zhCN.strings.ai);\n';
    markup = code.replace(/<script type="module">([\s\S]*?)<\/script>/g, (_, body) => {
      start += body;
      return "";
    });
  }
  const tag = block.form ? "form" : "section";
  files["index.html"] =
    '<!doctype html>\n<html lang="' +
    locale +
    '">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width,initial-scale=1">\n<title>' +
    block.title +
    " · WeiUI</title>\n</head>\n<body><main><" +
    tag +
    ' id="block"' +
    (block.form ? ' method="dialog" novalidate' : "") +
    '>\n<div id="problems" tabindex="-1" hidden></div>\n<div id="root">' +
    markup +
    '</div>\n<p role="status"></p>\n</' +
    tag +
    '></main><script type="module" src="./main.js"></script></body>\n</html>\n';
  files["main.js"] =
    'import "@wx-dev/ui/tokens/tokens.css";\nimport "./style.css";\nimport {connect} from "./behavior.js";\nconst root=document.getElementById("root");\n' +
    (block.ai ? 'import "@wx-dev/ui/css/ai.css";\n' : "") +
    start +
    '\nconnect(document.getElementById("block"),' +
    json({ name, locale }).trim() +
    ");\n";
  files["README.md"] =
    "# " +
    block.title +
    " · " +
    runtime +
    "\n\nInstall with pnpm install and keep pnpm-lock.yaml. Run pnpm dev or pnpm build && pnpm preview. The local ui.tgz supplies @wx-dev/ui. See block.json for version and SHA-256.\n\nEdit main.js to connect your application. The demo does not send data.\n";
  if (record.integration) {
    const { host, callbacks, behavior, cleanup } = record.integration;
    files["README.md"] += [
      "",
      locale === "zh" ? "## 接入应用" : "## Connect your app",
      "",
      host,
      "",
      ...Object.entries(callbacks).map(([signature, note]) => `- \`${signature}\` — ${note}`),
      "",
      behavior,
      "",
      cleanup,
      "",
    ].join("\n");
  }
  return files;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { values } = parseArgs({
    options: {
      list: { type: "boolean" },
      out: { type: "string" },
      block: { type: "string", default: "login" },
      framework: { type: "string", default: "react" },
      locale: { type: "string", default: "en" },
    },
  });
  if (values.list) {
    console.log(JSON.stringify({ blocks, frameworks, locales, limits }, null, 2));
    process.exit(0);
  }
  if (!values.out || existsSync(values.out)) throw new Error("Choose a new directory with --out");
  const files = project(values.block, values.framework, values.locale);
  mkdirSync(values.out, { recursive: true });
  for (const [name, data] of Object.entries(files))
    writeFileSync(join(values.out, name), data, { flag: "wx" });
  console.log(files["block.json"]);
}
