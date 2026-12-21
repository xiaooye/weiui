// Distributed alongside the generated index. No project imports, network or file writes.
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

const responsibilities = {
  login: [
    "Connect submit(data, signal) and recover(). Keep credentials out of logs and move focus to the error summary.",
    "接入 submit(data, signal) 和 recover()。不要记录凭据，校验失败时将焦点移到错误摘要。",
  ],
  settings: [
    "Persist edits with submit. Use onDirtyChange to guard navigation and retain the last saved values for Cancel.",
    "用 submit 保存设置，使用 onDirtyChange 提醒离页，取消时恢复最近保存值。",
  ],
  dashboard: [
    "Supply load(period, signal). Keep text values, empty states and retry controls accessible without a chart.",
    "提供 load(period, signal)。保留读得出的数值、空态和重试操作，无需依赖图形。",
  ],
  conversation: [
    "Supply respond(message, signal). Render untrusted output as text. Support cancellation and announcements. Authorize tools on the server.",
    "提供 respond(message, signal)。以文本显示不可信输出，保留中断和状态播报，由服务端授权工具。",
  ],
};

function main() {
  const { values } = parseArgs({
    options: {
      context: { type: "string" },
      block: { type: "string" },
      variant: { type: "string" },
      locale: { type: "string", default: "en" },
    },
  });
  const dir = dirname(fileURLToPath(import.meta.url));
  const manifest = JSON.parse(readFileSync(join(dir, "manifest.json"), "utf8"));
  function bytes(file) {
    const text = readFileSync(join(dir, file));
    if (createHash("sha256").update(text).digest("hex") !== manifest.files[file])
      throw Error("Bundle file mismatch: " + file);
    return text;
  }
  const data = JSON.parse(bytes("index.json"));
  const project = JSON.parse(readFileSync(values.context ?? 0, "utf8").replace(/^\uFEFF/, ""));
  const { runtime, installed } = project;
  if (
    project.schemaVersion !== 1 ||
    project.package !== data.package ||
    project.version !== data.version ||
    (installed !== null && installed !== data.version) ||
    manifest.version !== data.version ||
    manifest.fingerprint !== data.fingerprint
  )
    throw Error("Use matching CLI, toolkit and UI versions.");
  if (
    !Array.isArray(project.components) ||
    project.components.some((c) => typeof c?.name !== "string")
  )
    throw Error("Invalid context components.");
  if (!["react", "svelte", "vue", "elements"].includes(runtime))
    throw Error("Select a runtime with weiui context --framework.");
  const { block, locale, variant } = values;
  if (!["zh", "en"].includes(locale)) throw Error("Choose zh or en.");
  const names = new Set(project.components.map((c) => c.name));
  let workflow, selected;
  if (block !== undefined) {
    const page = data.examples.find(
      (item) => item.name === block && item.runtime === runtime && item.locale === locale,
    );
    if (!page || !Object.hasOwn(responsibilities, block))
      throw Error("No matching runnable block.");
    const path = ["examples", block, runtime, locale].join("/");
    for (const file of Object.keys(manifest.files))
      if (file.startsWith(path + "/")) {
        if (file.includes("\\") || file.split("/").includes(".."))
          throw Error("Invalid example path.");
        bytes(file);
      }
    const { integration } = JSON.parse(bytes(path + "/block.json"));
    workflow = {
      path,
      host: integration?.host ?? responsibilities[block][locale === "zh" ? 1 : 0],
      callbacks: integration?.callbacks,
      behavior: integration?.behavior,
      cleanup: integration?.cleanup,
      start: ["pnpm install --offline --ignore-scripts --frozen-lockfile", "pnpm dev"],
    };
    for (const name of page.components) names.add(name);
  }
  if (variant !== undefined) {
    const mapping = JSON.parse(bytes("mapping.json"));
    const id = variant.split("/").slice(0, 2).join("/");
    selected = mapping.forward[id]?.variants.find((v) => v.id === variant);
    if (!selected) throw Error("Unknown variant ID.");
    names.add(id.split("/")[1]);
  }
  if (!names.size)
    throw Error("Choose components with weiui context or supply --block or --variant.");
  const components = Array.from(names, (name) => {
    const c = data.components.find((item) => item.name === name);
    const entry = c?.imports[runtime];
    if (!entry)
      return {
        name,
        status: c ? "unsupported" : "unknown",
        available: Object.keys(c?.imports ?? {}),
      };
    const parts = c.parts.map((p) => {
      const required = p.props
        .filter((prop) => prop.required)
        .map((prop) => {
          const field =
            runtime === "elements" ? prop.elements : runtime === "vue" ? prop.vue : prop.name;
          return [field, prop.type];
        });
      return { name: p.name, required: Object.fromEntries(required), slots: p.slots };
    });
    return {
      name,
      id: c.id,
      status: c.status,
      ...entry,
      tag: runtime === "elements" ? c.element.tagName : undefined,
      parts,
      accessibility: c.accessibility,
      semantics: c.semantics,
      docs: c.docs,
      limitations: c.gaps,
    };
  });
  const styles = [data.package + "/tokens/tokens.css", data.package + "/css"];
  if (components.some((c) => c.path?.endsWith("/ai"))) styles.push(data.package + "/css/ai.css");
  return {
    schemaVersion: 1,
    version: data.version,
    fingerprint: data.fingerprint,
    runtime,
    installed,
    styles,
    workflow,
    variant: selected,
    components,
  };
}
try {
  console.log(JSON.stringify(main()));
} catch (error) {
  console.error(
    error instanceof SyntaxError || error.code
      ? "Could not read the context or bundle. Check the input files."
      : error.message,
  );
  process.exitCode = 1;
}
