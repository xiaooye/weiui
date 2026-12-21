// Local by default. Submit only the reviewed public documentation delta after deployment.
import { readFile } from "node:fs/promises";
import { parseArgs } from "node:util";

const { values } = parseArgs({
  options: {
    previous: { type: "string" },
    initial: { type: "boolean" },
    key: { type: "string" },
    submit: { type: "boolean" },
  },
});
const origin = "https://ui.wei-dev.com";
const manifest = "/search-manifest.json";
const local = new URL(`../apps/docs/public${manifest}`, import.meta.url);
function pages(text) {
  const data = JSON.parse(text);
  if (data.siteUrl !== origin || !data.pages?.["/"]) throw new Error("Invalid WeiUI manifest");
  for (const [path, hash] of Object.entries(data.pages)) {
    if (
      !/^\/(?:zh(?:\/docs(?:\/[\w-]+)*)?|docs(?:\/[\w-]+)*)?$/.test(path) ||
      typeof hash !== "string" ||
      !/^[a-f0-9]{64}$/.test(hash)
    ) {
      throw new Error(`Invalid entry for ${path}`);
    }
  }
  return data.pages;
}

if (values.initial && values.previous) throw new Error("Choose --initial or --previous, not both");
const current = pages(await readFile(local, "utf8"));
const previous = values.previous ? pages(await readFile(values.previous, "utf8")) : {};
const paths = new Set([...Object.keys(previous), ...Object.keys(current)]);
const changed = [...paths].filter((path) => previous[path] !== current[path]).sort();
const urlList = changed.map((path) => origin + path);
console.log(
  JSON.stringify(
    { mode: values.submit ? "submit" : "dry-run", count: changed.length, urlList },
    null,
    2,
  ),
);

async function deployedText(path) {
  const response = await fetch(origin + path, {
    redirect: "error",
    signal: AbortSignal.timeout(15000),
    headers: { "cache-control": "no-cache" },
  });
  if (!response.ok) throw new Error(`Public resource unavailable (HTTP ${response.status})`);
  return response.text();
}

if (values.submit && changed.length) {
  if (!values.previous && !values.initial)
    throw new Error("Supply --previous FILE or explicitly choose --initial");
  const key = values.key;
  if (!key || !/^[A-Za-z0-9-]{8,128}$/.test(key))
    throw new Error("Use --key with the public IndexNow proof key");
  if (changed.length > 10000) throw new Error("Too many URLs for one request");
  const live = pages(await deployedText(manifest));
  if (
    Object.keys(live).length !== Object.keys(current).length ||
    Object.keys(current).some((route) => current[route] !== live[route])
  ) {
    throw new Error("The deployed documentation differs from this build");
  }
  if ((await deployedText(`/${key}.txt`)).trim() !== key)
    throw new Error("Invalid public IndexNow proof");
  const result = await fetch("https://api.indexnow.org/indexnow", {
    method: "POST",
    headers: { "content-type": "application/json; charset=utf-8" },
    redirect: "error",
    signal: AbortSignal.timeout(20000),
    body: JSON.stringify({ host: new URL(origin).hostname, key, urlList }),
  });
  if (result.status !== 200)
    throw new Error(`IndexNow HTTP ${result.status}. Keep the previous manifest until confirmed.`);
  console.log("IndexNow received the URLs. Indexing remains unconfirmed.");
}
