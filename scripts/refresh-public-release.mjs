// Run after publishing all three packages. Keep the last confirmed release during a staged rollout.
import { readFile, writeFile } from "node:fs/promises";

const path = (file) => new URL(`../${file}`, import.meta.url);
const { name, version } = JSON.parse(await readFile(path("packages/ui/package.json"), "utf8"));
const packages = await Promise.all(
  [name, `${name}-cli`, `${name}-mcp`].map(async (id) => {
    const url = `https://registry.npmjs.org/${id.replace("/", "%2f")}`;
    const response = await fetch(url, { signal: AbortSignal.timeout(15000) });
    if (!response.ok) throw new Error(`${id}: npm HTTP ${response.status}`);
    const data = await response.json();
    const manifest = data.versions?.[version];
    const publishedAt = data.time?.[version];
    if (
      data["dist-tags"]?.latest !== version ||
      manifest?.name !== id ||
      manifest.version !== version ||
      !manifest.dist?.integrity ||
      !publishedAt
    ) {
      throw new Error(`${id}@${version} is not confirmed as latest. Keeping the previous record.`);
    }
    return {
      name: id,
      publishedAt,
      integrity: manifest.dist.integrity,
      url: `https://www.npmjs.com/package/${id}/v/${version}`,
    };
  }),
);
// Use the release revision's docs build. Do not update the README during a regular build.
const { documentation } = JSON.parse(await readFile(path("apps/docs/public/facts.json"), "utf8"));
const { byFramework, total } = documentation.registry;
const counts = [
  total,
  byFramework.react,
  byFramework.vue,
  byFramework.svelte,
  byFramework.elements,
  documentation.mcp.count,
];
if (
  documentation.version !== version ||
  documentation.registry.source !== `${name}/core/registry` ||
  counts.some((n) => !Number.isSafeInteger(n) || n <= 0) ||
  documentation.registry.components.length !== total ||
  documentation.mcp.tools.length !== documentation.mcp.count
)
  throw new Error(
    "Rebuild the documentation on the release revision before updating the release record",
  );
const readme = await readFile(path("README.md"), "utf8");
const region = /<!-- weiui:release -->[\s\S]*?<!-- \/weiui:release -->/;
if (!region.test(readme)) throw new Error("README release block missing");
const summary = [
  "<!-- weiui:release -->",
  `**[WeiUI ${version}](${packages[0].url})** · ${total} components · ${documentation.mcp.count} MCP tools`,
  "",
  `React **${byFramework.react}** · Vue **${byFramework.vue}** · Svelte **${byFramework.svelte}** · Web Components **${byFramework.elements}**`,
  "<!-- /weiui:release -->",
].join(readme.includes("\r\n") ? "\r\n" : "\n");
const record = { version, packages };
await writeFile(
  path("apps/docs/src/lib/published-release.json"),
  `${JSON.stringify(record, null, 2)}\n`,
);
await writeFile(
  path("README.md"),
  readme.replace(region, () => summary),
);
console.log(`Recorded ${packages.length} public packages at ${version}`);
