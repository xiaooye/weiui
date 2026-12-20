import { readFileSync } from "node:fs";
import { join } from "node:path";
import { format, messagesOf } from "../../i18n";
import { renderLocale } from "../../i18n/server";
import { apiReferenceData, runtimeExamples } from "../../lib/api-reference";
import type { ApiRuntime } from "../../lib/api-reference-types";
import { type RuntimeSize, type RuntimeTab, RuntimeTabsView } from "./RuntimeTabsView";

const LABEL = { react: "React", vue: "Vue", svelte: "Svelte", elements: "Elements" } as const;
type Row = Omit<RuntimeSize, "common" | "bundler" | "compiler"> & {
  name: string;
  runtime: ApiRuntime;
  value: string;
};

function sizeIndex() {
  const [header, ...rows] = readFileSync(
    join(process.cwd(), "src/lib/component-sizes.jsonl"),
    "utf8",
  )
    .trim()
    .split("\n");
  if (!header) throw new Error("Missing component size methodology");
  const { methodology, commonRuntime } = JSON.parse(header);
  const index = new Map<string, RuntimeSize>();
  for (const line of rows) {
    const { name, runtime, value, importPath, bundled, direct }: Row = JSON.parse(line);
    const entry = apiReferenceData().matrix[name]?.[runtime];
    const key = `${name}/${runtime}`;
    if (
      !entry ||
      entry.support === "missing" ||
      entry.value !== value ||
      (entry.directPath ?? entry.importPath) !== importPath ||
      index.has(key) ||
      Boolean(direct) !== (runtime === "elements")
    )
      throw new Error(`Stale component size data for ${key}`);
    index.set(key, {
      importPath,
      bundled,
      ...(direct ? { direct } : {}),
      common: commonRuntime[runtime].bundled,
      bundler: [methodology.bundler.name, methodology.bundler.version].join(" "),
      ...(runtime === "svelte" ? { compiler: methodology.svelteCompiler } : {}),
    });
  }
  return index;
}
let sizes: ReturnType<typeof sizeIndex> | undefined;

/** Join the three build products by public component name and runtime. */
export function RuntimeTabs({ component }: { component: string }) {
  const data = apiReferenceData(),
    available = data.components[component]?.runtimes;
  sizes ??= sizeIndex();
  const index = sizes;
  const tabs: RuntimeTab[] = runtimeExamples(component).map(([runtime, example]) => {
    const parts = data.bindings[component]?.[runtime];
    const size = index.get(`${component}/${runtime}`);
    if (!parts?.length || !size || !example.code.includes(size.importPath))
      throw new Error(`Incomplete runtime reference for ${component}/${runtime}`);
    return {
      runtime,
      label: LABEL[runtime],
      code: example.code,
      language: example.language,
      origin: example.origin,
      parts,
      size,
    };
  });
  if (!available?.length || tabs.length !== available.length)
    throw new Error(`Missing examples for ${component}`);
  const t = messagesOf(renderLocale().content).runtimes;
  return (
    <details className="wui-native-reference wui-example-reference">
      <summary>{format(t.examples, { component })}</summary>
      <RuntimeTabsView component={component} tabs={tabs} />
    </details>
  );
}
