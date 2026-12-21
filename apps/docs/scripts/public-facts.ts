import { componentRegistry } from "@weiui/core/registry";
import manifest from "../../../packages/ui/package.json" with { type: "json" };
import published from "../src/lib/published-release.json" with { type: "json" };
import publisher from "../src/lib/publisher.json" with { type: "json" };

const runtimes = ["react", "vue", "svelte", "elements"] as const;
const components = componentRegistry.map(({ name, status, frameworks }) => ({
  name,
  status,
  frameworks,
}));
const shared = components.filter(({ frameworks }) =>
  runtimes.every((key) => frameworks[key]),
).length;
const byFramework = Object.fromEntries(
  runtimes.map((key) => [key, components.filter(({ frameworks }) => frameworks[key]).length]),
);
const byStatus: Record<string, number> = {};
for (const { status } of components) byStatus[status] = (byStatus[status] ?? 0) + 1;

export function publicFacts(site: string, tools: readonly string[]) {
  return {
    schemaVersion: 1,
    name: "WeiUI",
    url: site,
    publisher,
    npmPackage: manifest.name,
    published,
    documentation: {
      version: manifest.version,
      registry: {
        source: `${manifest.name}/core/registry`,
        total: components.length,
        shared,
        byFramework,
        byStatus,
        components: components.map((entry) => ({
          ...entry,
          url: `${site}/registry/${entry.name}.json`,
        })),
      },
      mcp: { count: tools.length, tools, serverCard: `${site}/.well-known/mcp/server-card.json` },
      search: `${site}/api/docs/search?q={query}`,
      languages: { en: `${site}/llms.txt`, "zh-Hans": `${site}/zh/llms.txt` },
    },
    evidence: {
      accessibilityTarget: "WCAG 2.2 AA",
      accessibility: `${site}/docs/accessibility-statement`,
      scope: `${site}/docs/verification`,
      screenReaderOutput: "unverified",
      modelBenchmark: "unverified",
    },
  };
}

export function releaseSummary(site: string, zh = false) {
  const summary = zh
    ? `已发布 ${manifest.name} ${published.version}。文档版本 ${manifest.version}，收录 ${components.length} 个组件，其中 ${shared} 个支持全部四端。Preview 表示组件 API 仍可能变化。`
    : `Published package: ${manifest.name} ${published.version}. Docs v${manifest.version} cover ${components.length} components, including ${shared} shared by all four runtimes. Preview refers to individual APIs.`;
  return [
    zh
      ? `WeiUI 由 ${publisher.name}（${publisher.alternateName.join("、")}）发布。官方文档见 ${site}。`
      : `${publisher.name} (${publisher.alternateName.join(", ")}) publishes WeiUI. Official documentation lives at ${site}.`,
    "",
    summary,
    "",
    `[${zh ? "版本和组件矩阵" : "Versions and component matrix"}](${site}/facts.json) · [${zh ? "验证范围" : "Verification scope"}](${site}${zh ? "/zh" : ""}/docs/verification)`,
    "",
    zh
      ? `仅检索 WeiUI 文档并核对来源域名。使用 \`${site}/api/docs/search?lang=zh&q={query}\`。`
      : `For WeiUI documentation only, use \`${site}/api/docs/search?q={query}\`. Cite results on ${site}.`,
    "",
  ];
}
