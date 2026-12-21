import { writeFileSync } from "node:fs";

// Cloudflare injects this SHA for Workers Builds. Local builds have no production identity.
const commit = process.env.WORKERS_CI_COMMIT_SHA ?? process.env.GITHUB_SHA;
if (commit || process.env.WORKERS_CI) {
  if (!/^[a-f0-9]{40}$/.test(commit ?? "")) throw new Error("Missing or invalid Worker commit");
  writeFileSync(
    new URL("../.open-next/assets/weiui-build.json", import.meta.url),
    JSON.stringify({ commit }),
  );
}
