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

// Return only the literal to review. Never include the surrounding application code.
function preview(source, warning, components, runtime, pkg) {
  if (components.some((c) => !c.path)) return;
  const { code, line, target } = warning;
  function range(start, before, after) {
    return { line, column: start + 1, endColumn: start + before.length + 1, before, after };
  }
  if (code === "WUI009" && runtime === "react") {
    const match =
      /^\s*import\s*\{\s*(\w+)(?:\s+as\s+[\w$]+)?\s*\}\s*from\s*(["'])([^"']+)\2\s*;?\s*$/d.exec(
        source,
      );
    if (!match || match[3] !== pkg + "/react") return;
    const owners = components.filter((c) => c.symbols.includes(match[1]));
    if (owners.length === 1 && owners[0].path.startsWith(pkg + "/react/"))
      return range(match.indices[3][0], match[3], owners[0].path);
  }
  if (code === "WUI014" && target === "tabindex") {
    // Only a literal on a single simple opening tag. Exclude spreads and duplicate attributes.
    const match =
      /^\s*<([A-Za-z][\w-]*)\s+(?:tabIndex|tabindex)\s*=\s*(?:"(\+?\d+)"|'(\+?\d+)'|\{(\+?\d+)\}|(\+?\d+))\s*\/?>(?:[^<>]*<\/\1>)?\s*$/d.exec(
        source,
      );
    if (!match || (match[5] && runtime !== "elements")) return;
    const i = match.findIndex((value, index) => index > 1 && value !== undefined);
    if (Number(match[i]) > 0) return range(match.indices[i][0], match[i], "0");
  }
}

const guidance = {
  "accessible-name": [
    "Check whether a child renders the title in every state before adding a second name.",
    "先看各个状态下子组件是否渲染了标题，避免重复命名。",
  ],
  dynamic: [
    "Inspect the rendered value in the relevant states, including missing or empty data.",
    "核对各状态渲染后的实际值，包括数据缺失或为空时。",
  ],
  spread: [
    "Trace spread props and their override order at the call site.",
    "回到调用位置核对展开属性的值和覆盖顺序。",
  ],
  manual: [
    "Read the local check-usage message and inspect the rendered element.",
    "查看本地 check-usage 详情并核对渲染后的元素。",
  ],
};

function inspect(values, project, components, catalog) {
  const { review, runtime, installed, version } = project;
  const syntax = { react: "jsx", vue: "vue", svelte: "svelte", elements: "html" }[runtime];
  if (!review || installed !== version || review.syntax !== syntax || !values.file)
    throw Error(
      "Run weiui context --file with matching packages and pass the same --file to brief.",
    );
  const file = readFileSync(values.file);
  if (createHash("sha256").update(file).digest("hex") !== review.sha256)
    throw Error("Source changed. Regenerate the context before reviewing edits.");
  const lines = file.toString("utf8").split(/\r\n?|\n/);
  const valid = (n) => Number.isSafeInteger(n) && n >= 1 && n <= lines.length;
  const line = values.line === undefined ? undefined : Number(values.line);
  if (line !== undefined && (!valid(line) || !/^\d+$/.test(values.line)))
    throw Error("Choose a line in this file, starting at 1.");
  const { warnings, unresolved } = review;
  const lang = values.locale === "zh" ? 1 : 0;
  if (
    !Array.isArray(warnings) ||
    !Array.isArray(unresolved) ||
    warnings.some(
      (w) =>
        !valid(w?.line) ||
        catalog.get(w.code)?.source !== "usage-rule" ||
        (w.target !== undefined && (w.code !== "WUI014" || w.target !== "tabindex")),
    ) ||
    unresolved.some(
      (u) => !valid(u?.line) || typeof u.reason !== "string" || !Object.hasOwn(guidance, u.reason),
    )
  )
    throw Error("Invalid review. Regenerate the context.");
  const focus = warnings.filter((w) => line === undefined || w.line === line);
  const pending = unresolved.filter((u) => line === undefined || u.line === line);
  // The JSX reader also flags a numeric tabIndex={...} literal as dynamic.
  // Keep that limitation visible. The anchored match excludes any other expression.
  const numericTab =
    runtime === "react" &&
    focus[0]?.target === "tabindex" &&
    pending.length === 1 &&
    pending[0].reason === "dynamic";
  const replacement =
    line && focus.length === 1 && (!pending.length || numericTab)
      ? preview(lines[line - 1], focus[0], components, runtime, project.package)
      : undefined;
  return {
    sha256: review.sha256,
    line,
    totals: { warnings: warnings.length, unresolved: unresolved.length },
    warnings: focus.map(({ code, line }) => ({ code, line })),
    diagnostics: Array.from(new Set(focus.map((w) => w.code)), (code) => catalog.get(code)),
    unresolved: pending.map(({ line, reason }) => ({ line, reason })),
    guidance: Object.fromEntries(
      [...new Set(pending.map((u) => u.reason))].map((reason) => [reason, guidance[reason][lang]]),
    ),
    decision: replacement
      ? "preview"
      : pending.length
        ? "verify-in-app"
        : focus.length
          ? "manual"
          : line
            ? "no-match"
            : "no-findings",
    replacement,
    beforeApplying: replacement
      ? focus[0].target === "tabindex"
        ? [
            "Check DOM order and keyboard navigation before changing focus order.",
            "修改前核对 DOM 顺序与键盘导航。",
          ][lang]
        : [
            "Confirm the public subpath and its optional dependencies.",
            "确认公开子路径和所需的可选依赖。",
          ][lang]
      : undefined,
  };
}

function main() {
  const { values } = parseArgs({
    options: {
      context: { type: "string" },
      file: { type: "string" },
      line: { type: "string" },
      diagnostic: { type: "string" },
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
  const inspecting =
    values.file !== undefined || values.line !== undefined || project.review !== undefined;
  const lookup = values.diagnostic?.toUpperCase();
  const catalog = new Map(
    inspecting || lookup !== undefined
      ? JSON.parse(bytes("diagnostics.json")).map((entry) => [entry.code, entry])
      : [],
  );
  if (lookup !== undefined && !catalog.has(lookup)) throw Error("Unknown diagnostic code.");
  if (!names.size && !inspecting && !lookup)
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
    lookup: catalog.get(lookup),
    review: inspecting ? inspect(values, project, components, catalog) : undefined,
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
