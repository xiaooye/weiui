#!/usr/bin/env node
// Checks the BUILT docs site (apps/docs/.next and apps/docs/public, after `pnpm build`) against
// every applicable item of Cloudflare's agent-readiness diagnosis; the items, the specifications
// and why some do not apply are in docs/design/agent-readiness.md. It starts the built site with
// `next start` on a free local port (the OpenNext preview cannot run here: its standalone build
// needs symlinks Windows refuses without developer mode) and asks it what an agent would:
// robots.txt, the sitemap and every page in it, every page's Markdown twin by `.md` URL and by
// `Accept: text/markdown`, the Link header, the API catalog and every link in it, the MCP Server
// Card, the MCP endpoint itself, the AI Catalog, the skills index and its archives, auth.md, the
// WebMCP module (run against a fake registration API and the live endpoint). What only OpenNext
// applies (the page's `Vary` on Cloudflare) is checked in the routes manifest it reads.
//
//   node scripts/check-agent-readiness.mjs
//
// Success prints one line; failure prints one JSON line naming every failed item and exits 1.

import { spawn, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { gunzipSync } from "node:zlib";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const docs = join(root, "apps", "docs");
const failures = [];
const fail = (item, problem) => failures.push({ item, problem });
let checked = 0;

/** Runs one item's checks; an exception is that item's failure. */
async function item(name, run) {
  checked++;
  try {
    await run((problem) => fail(name, problem));
  } catch (error) {
    fail(name, error instanceof Error ? error.message : String(error));
  }
}

function finish() {
  if (failures.length > 0) {
    console.log(JSON.stringify({ check: "agent-readiness", failures }));
    process.exit(1);
  }
  console.log(`Agent readiness: ${checked} items checked against the built site, all pass.`);
}

if (!existsSync(join(docs, ".next", "BUILD_ID"))) {
  fail("build", "apps/docs/.next has no build: run `pnpm build` first");
  finish();
}

const freePort = () =>
  new Promise((resolve, reject) => {
    const probe = createServer();
    probe.once("error", reject);
    probe.listen(0, "127.0.0.1", () => {
      const { port } = probe.address();
      probe.close(() => resolve(port));
    });
  });

const port = await freePort();
const base = `http://127.0.0.1:${port}`;
const nextBin = createRequire(join(docs, "package.json")).resolve("next/dist/bin/next");
const server = spawn(process.execPath, [nextBin, "start", "-p", String(port), "-H", "127.0.0.1"], {
  cwd: docs,
  env: { ...process.env, NODE_ENV: "production", NEXT_TELEMETRY_DISABLED: "1" },
  stdio: ["ignore", "pipe", "pipe"],
});
let serverLog = "";
server.stdout.on("data", (chunk) => {
  serverLog += chunk;
});
server.stderr.on("data", (chunk) => {
  serverLog += chunk;
});

function stopServer() {
  if (server.exitCode !== null) return;
  if (process.platform === "win32")
    spawnSync("taskkill", ["/pid", String(server.pid), "/T", "/F"], { stdio: "ignore" });
  else server.kill("SIGTERM");
}
process.on("exit", stopServer);

/** GET (or another method) against the local server; `path` may be a full site URL. */
let site = "";
const local = (path) => (site && path.startsWith(site) ? path.slice(site.length) || "/" : path);
async function get(path, init = {}) {
  const response = await fetch(`${base}${local(path)}`, { redirect: "manual", ...init });
  return response;
}
async function text(path, init) {
  const response = await get(path, init);
  return { response, body: await response.text() };
}

const started = Date.now();
for (;;) {
  try {
    if ((await fetch(`${base}/robots.txt`)).ok) break;
  } catch {
    // Not listening yet.
  }
  if (server.exitCode !== null || Date.now() - started > 60_000) {
    fail("server", `next start did not answer: ${serverLog.trim().slice(-400)}`);
    finish();
  }
  await new Promise((resolve) => setTimeout(resolve, 300));
}

/** Every same-site URL found anywhere, resolved once at the end. */
const links = new Map();
const noteLink = (href, from) => {
  const url = href.split("#")[0];
  if (url === "" || (!url.startsWith("/") && !(site && url.startsWith(site)))) return;
  if (url.includes("{") || url.startsWith("//")) return;
  if (!links.has(url)) links.set(url, from);
};

// The site's languages (apps/docs/src/i18n/config.ts): the default one has the unprefixed
// addresses, every other one its own prefix (`/zh`, `/zh/docs/…`), with the same pages under it.
const localeConfig = readFileSync(join(docs, "src", "i18n", "config.ts"), "utf8");
const locales = [
  ...(/export const LOCALES = \[([^\]]*)\]/.exec(localeConfig)?.[1] ?? "").matchAll(/"([^"]+)"/g),
].map((match) => match[1]);
const defaultLocale = /export const DEFAULT_LOCALE[^=]*= "([^"]+)"/.exec(localeConfig)?.[1];
const prefixes = locales.filter((locale) => locale !== defaultLocale).map((locale) => `/${locale}`);
/** A route's language prefix ("" for the default language) and the route without it. */
const splitLocale = (route) => {
  const prefix = prefixes.find((each) => route === each || route.startsWith(`${each}/`)) ?? "";
  return { prefix, rest: route.slice(prefix.length) || "/" };
};
const isDocsPage = (route) => {
  const { rest } = splitLocale(route);
  return rest === "/" || rest === "/docs" || rest.startsWith("/docs/");
};
const markdownPathOf = (route) => {
  const { prefix, rest } = splitLocale(route);
  return rest === "/" ? `${prefix}/index.md` : `${route}.md`;
};
/** The lines of a Markdown text outside its fenced code blocks. */
const prose = (markdown) => markdown.replace(/^(```|~~~)[^\n]*\n[\s\S]*?^\1[ \t]*$/gm, "");

// --- Level 1 --------------------------------------------------------------------------------

let routes = [];
await item("sitemap", async (problem) => {
  const { response, body } = await text("/sitemap.xml");
  if (response.status !== 200) return problem(`/sitemap.xml answered ${response.status}`);
  if (!/xml/.test(response.headers.get("content-type") ?? ""))
    problem(`/sitemap.xml is ${response.headers.get("content-type")}`);
  if (!/^<\?xml[^>]*>\s*<urlset\b[^>]*sitemaps\.org\/schemas\/sitemap\/0\.9/.test(body))
    problem("/sitemap.xml is not a sitemaps.org urlset");
  const locs = [...body.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
  if (locs.length === 0) return problem("/sitemap.xml lists no URL");
  site = new URL(locs[0]).origin;
  routes = locs.map((loc) => {
    if (!loc.startsWith(site)) problem(`${loc} is not on ${site}`);
    return loc.slice(site.length) || "/";
  });
  for (const route of routes) {
    const page = await get(route);
    if (page.status !== 200) problem(`${route} (in the sitemap) answered ${page.status}`);
  }
  if (locales.length === 0 || defaultLocale === undefined)
    problem("the site's languages could not be read from apps/docs/src/i18n/config.ts");
  for (const prefix of prefixes)
    if (!routes.includes(prefix))
      problem(`the sitemap does not list ${prefix}, a language's home page`);
});

await item("robots.txt, AI crawler rules, Content Signals", async (problem) => {
  const { response, body } = await text("/robots.txt");
  if (response.status !== 200) return problem(`/robots.txt answered ${response.status}`);
  if (!(response.headers.get("content-type") ?? "").startsWith("text/plain"))
    problem(`/robots.txt is ${response.headers.get("content-type")}`);
  const group = body.split(/\n\s*\n/)[0].split("\n");
  const agents = group
    .filter((line) => /^User-agent:/i.test(line))
    .map((line) => line.slice(11).trim());
  if (!agents.includes("*")) problem("no `User-agent: *` group");
  // The crawlers Cloudflare's check names (https://isitagentready.com/.well-known/agent-skills/ai-rules/SKILL.md).
  for (const bot of [
    "OAI-SearchBot",
    "Claude-SearchBot",
    "PerplexityBot",
    "GPTBot",
    "ClaudeBot",
    "Google-Extended",
  ])
    if (!agents.includes(bot)) problem(`${bot} is not named in the group`);
  const signal = group.find((line) => /^Content-Signal:/i.test(line));
  if (!signal) problem("no Content-Signal line in the group");
  else
    for (const use of ["search", "ai-input", "ai-train"])
      if (!new RegExp(`\\b${use}=yes\\b`).test(signal))
        problem(`Content-Signal does not allow ${use}`);
  if (!group.some((line) => /^Allow: \/\s*$/.test(line))) problem("the group does not allow /");
  const sitemap = /^Sitemap: (\S+)$/m.exec(body)?.[1];
  if (sitemap !== `${site}/sitemap.xml`) problem(`Sitemap line is ${sitemap}`);
});

const twins = new Map();
await item("Markdown negotiation", async (problem) => {
  const docsRoutes = routes.filter(isDocsPage);
  if (docsRoutes.length < 10)
    problem(`only ${docsRoutes.length} documentation pages in the sitemap`);
  for (const route of docsRoutes) {
    const path = markdownPathOf(route);
    const twin = await text(path);
    if (twin.response.status !== 200) {
      problem(`${path} answered ${twin.response.status}`);
      continue;
    }
    twins.set(path, twin.body);
    if (!(twin.response.headers.get("content-type") ?? "").startsWith("text/markdown"))
      problem(`${path} is ${twin.response.headers.get("content-type")}`);
    if (!/^---\ntitle: .+\n[\s\S]*?\n---\n\n# .+/.test(twin.body))
      problem(`${path} does not start with front matter and a title`);
    // A page under a language's prefix says which language its text is in.
    if (splitLocale(route).prefix !== "" && !/^lang: \S+$/m.test(twin.body.split("\n---\n")[0]))
      problem(`${path} does not name its language`);
    const outside = prose(twin.body);
    if (/^import\s.+\sfrom\s/m.test(outside) || /<(Preview|ComponentPreview)\b/.test(outside))
      problem(`${path} still holds MDX`);
    for (const match of outside.matchAll(/\]\(([^)\s]+)\)/g)) noteLink(match[1], path);

    const negotiated = await text(route, { headers: { accept: "text/markdown" } });
    if (negotiated.response.status !== 200)
      problem(`${route} as Markdown answered ${negotiated.response.status}`);
    if (!(negotiated.response.headers.get("content-type") ?? "").startsWith("text/markdown"))
      problem(
        `${route} with Accept: text/markdown is ${negotiated.response.headers.get("content-type")}`,
      );
    if (!/\baccept\b/i.test(negotiated.response.headers.get("vary") ?? ""))
      problem(`${route} as Markdown has no Vary: Accept`);
    if (negotiated.body !== twin.body) problem(`${route} as Markdown differs from ${path}`);

    const html = await get(route, { headers: { accept: "text/html,application/xhtml+xml" } });
    if (!(html.headers.get("content-type") ?? "").startsWith("text/html"))
      problem(`${route} for a browser is ${html.headers.get("content-type")}`);
    const link = html.headers.get("link") ?? "";
    if (!link.includes(`<${path}>; rel="alternate"; type="text/markdown"`))
      problem(`${route} does not link its Markdown twin`);
    await html.body?.cancel();
  }
  // A browser's Accept never lists text/markdown, and an agent's weight of zero refuses it.
  const refused = await get("/docs", { headers: { accept: "text/markdown;q=0, text/html" } });
  if (!(refused.headers.get("content-type") ?? "").startsWith("text/html"))
    problem("Accept: text/markdown;q=0 still answered Markdown");
  await refused.body?.cancel();

  // Next keeps the page's own Vary under `next start`; on Cloudflare, OpenNext lets these
  // configured headers replace it, so the HTML a Worker sends varies on Accept as well.
  const manifest = JSON.parse(readFileSync(join(docs, ".next", "routes-manifest.json"), "utf8"));
  const sources = ["", ...prefixes].flatMap((prefix) => [
    prefix === "" ? "/" : prefix,
    `${prefix}/docs`,
    `${prefix}/docs/:path+`,
  ]);
  for (const source of sources) {
    const rule = manifest.headers.find((entry) => entry.source === source);
    const vary = rule?.headers.find((header) => header.key.toLowerCase() === "vary")?.value ?? "";
    if (!/\bAccept\b/.test(vary) || !/\brsc\b/.test(vary))
      problem(`the configured Vary of ${source} is "${vary}", not Next's list and Accept`);
  }
});

// --- Level 2 --------------------------------------------------------------------------------

await item("Link headers", async (problem) => {
  const home = await get("/");
  const link = home.headers.get("link") ?? "";
  await home.body?.cancel();
  for (const rel of ["api-catalog", "service-desc", "service-doc", "describedby"]) {
    const target = new RegExp(`<([^>]+)>;[^,]*rel="${rel}"`).exec(link)?.[1];
    if (!target) problem(`the home page's Link header has no rel="${rel}"`);
    else noteLink(target, `Link rel=${rel}`);
  }
});

let catalogItems = [];
await item("API catalog", async (problem) => {
  const { response, body } = await text("/.well-known/api-catalog");
  if (response.status !== 200) return problem(`answered ${response.status}`);
  const type = response.headers.get("content-type") ?? "";
  if (!type.startsWith("application/linkset+json")) problem(`content type ${type}`);
  if (!type.includes('profile="https://www.rfc-editor.org/info/rfc9727"'))
    problem("no RFC 9727 profile");
  const head = await get("/.well-known/api-catalog", { method: "HEAD" });
  if (!/rel="api-catalog"/.test(head.headers.get("link") ?? ""))
    problem("HEAD has no Link rel=api-catalog (RFC 9727 §2)");
  const { linkset } = JSON.parse(body);
  if (!Array.isArray(linkset) || linkset.length === 0) return problem("no linkset array");
  for (const entry of linkset) {
    if (typeof entry.anchor !== "string" || !entry.anchor.startsWith(site))
      problem(`an entry's anchor is ${entry.anchor}`);
    for (const [relation, targets] of Object.entries(entry)) {
      if (relation === "anchor") continue;
      if (!Array.isArray(targets)) problem(`${entry.anchor} ${relation} is not an array`);
      for (const target of targets) {
        if (typeof target.href !== "string") problem(`${entry.anchor} ${relation} has no href`);
        else noteLink(target.href, `api-catalog ${relation}`);
      }
    }
  }
  catalogItems = (
    linkset.find((entry) => entry.anchor === `${site}/.well-known/api-catalog`)?.item ?? []
  ).map((target) => target.href);
  if (!linkset.some((entry) => entry["service-desc"] && entry["service-doc"]))
    problem("no API entry with both service-desc and service-doc");
  for (const required of [
    "/mcp",
    "/registry/index.json",
    "/schema.json",
    "/tokens.dtcg.json",
    "/llms.txt",
    "/search-index.json",
  ])
    if (!catalogItems.includes(`${site}${required}`))
      problem(`the catalog does not list ${required}`);
  for (const path of twins.keys())
    if (!catalogItems.includes(`${site}${path}`)) problem(`the catalog does not list ${path}`);
});

await item("auth statement (auth.md)", async (problem) => {
  const { response, body } = await text("/auth.md");
  if (response.status !== 200) return problem(`answered ${response.status}`);
  if (!(response.headers.get("content-type") ?? "").startsWith("text/markdown"))
    problem(`content type ${response.headers.get("content-type")}`);
  if (!/^# .*auth\.md/.test(body)) problem("the first line is not an H1 naming auth.md");
  for (const match of body.matchAll(/^- (https?:\/\/\S+)/gm)) noteLink(match[1], "auth.md");
  // What auth.md says does not exist, and the A2A Agent Card, must not exist.
  for (const path of [
    "/.well-known/oauth-protected-resource",
    "/.well-known/oauth-authorization-server",
    "/.well-known/openid-configuration",
    // No A2A agent (docs/design/agent-readiness.md), so no Agent Card.
    "/.well-known/agent-card.json",
  ]) {
    const absent = await get(path);
    await absent.body?.cancel();
    if (absent.status !== 404) problem(`${path} answered ${absent.status}, but the site has none`);
  }
});

// --- Level 3 --------------------------------------------------------------------------------

let card;
await item("MCP Server Card", async (problem) => {
  const reserved = await text("/mcp/server-card");
  const wellKnown = await text("/.well-known/mcp/server-card.json");
  for (const [path, answer] of [
    ["/mcp/server-card", reserved],
    ["/.well-known/mcp/server-card.json", wellKnown],
  ]) {
    if (answer.response.status !== 200) problem(`${path} answered ${answer.response.status}`);
    if (
      !(answer.response.headers.get("content-type") ?? "").startsWith(
        "application/mcp-server-card+json",
      )
    )
      problem(`${path} is ${answer.response.headers.get("content-type")}`);
    if (answer.response.headers.get("access-control-allow-origin") !== "*")
      problem(`${path} has no open CORS`);
  }
  if (reserved.body !== wellKnown.body) problem("the two locations serve different cards");
  card = JSON.parse(reserved.body);
  if (card.$schema !== "https://static.modelcontextprotocol.io/schemas/v1/server-card.schema.json")
    problem(`$schema is ${card.$schema}`);
  if (!/^[a-zA-Z0-9.-]+\/[a-zA-Z0-9._-]+$/.test(card.name ?? ""))
    problem(`name ${card.name} is not reverse-DNS/name`);
  if (typeof card.version !== "string" || /[\^~><*x]/.test(card.version))
    problem(`version ${card.version}`);
  if (
    typeof card.description !== "string" ||
    card.description.length < 1 ||
    card.description.length > 100
  )
    problem("description is not 1–100 characters");
  const remote = card.remotes?.[0];
  if (remote?.type !== "streamable-http" || remote?.url !== `${site}/mcp`)
    problem("remotes[0] is not the /mcp endpoint");
  if (
    !Array.isArray(remote?.supportedProtocolVersions) ||
    remote.supportedProtocolVersions.length === 0
  )
    problem("no supported protocol versions");
  // The fields Cloudflare's check reads (the SEP-1649 draft).
  if (!card.serverInfo?.name || !card.serverInfo?.version)
    problem("no serverInfo name and version");
  if (card.transport?.endpoint !== `${site}/mcp`) problem("transport.endpoint is not /mcp");
  if (typeof card.capabilities !== "object" || !card.capabilities?.tools)
    problem("capabilities do not name tools");
  const etag = reserved.response.headers.get("etag");
  if (!etag) problem("no ETag");
  else {
    const again = await get("/mcp/server-card", { headers: { "if-none-match": etag } });
    if (again.status !== 304) problem(`If-None-Match answered ${again.status}, not 304`);
  }
  if (card.websiteUrl) noteLink(card.websiteUrl, "server card websiteUrl");
});

const rpc = async (method, params = {}) => {
  const response = await get("/mcp", {
    method: "POST",
    headers: { "content-type": "application/json", accept: "application/json, text/event-stream" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
  });
  return { response, body: await response.json() };
};

let toolNames = [];
await item("remote MCP endpoint", async (problem) => {
  const init = await rpc("initialize", {
    protocolVersion: card?.remotes?.[0]?.supportedProtocolVersions?.[0] ?? "2025-06-18",
    capabilities: {},
    clientInfo: { name: "check-agent-readiness", version: "0" },
  });
  if (init.response.status !== 200) return problem(`initialize answered ${init.response.status}`);
  const info = init.body.result?.serverInfo;
  if (card && (info?.name !== card.serverInfo?.name || info?.version !== card.serverInfo?.version))
    problem(
      `the server says ${info?.name} ${info?.version}, the card ${card.serverInfo?.name} ${card.serverInfo?.version}`,
    );
  if (
    card &&
    !card.remotes[0].supportedProtocolVersions.includes(init.body.result?.protocolVersion)
  )
    problem(`negotiated ${init.body.result?.protocolVersion}, which the card does not list`);
  const list = await rpc("tools/list");
  toolNames = (list.body.result?.tools ?? []).map((tool) => tool.name);
  if (toolNames.length === 0) problem("tools/list is empty");
  const tokens = await rpc("tools/call", { name: "get_tokens", arguments: { group: "color" } });
  if (!/--wui-color-/.test(tokens.body.result?.content?.[0]?.text ?? ""))
    problem("get_tokens did not answer tokens");
  const component = await rpc("tools/call", {
    name: "get_component",
    arguments: { name: "Dialog" },
  });
  if (!/Dialog/.test(component.body.result?.content?.[0]?.text ?? ""))
    problem("get_component did not describe Dialog");
  const doc = await rpc("resources/read", { uri: "weiui://docs/index" });
  if (!(doc.body.result?.contents?.[0]?.text ?? "").startsWith("#"))
    problem("the docs index resource is empty");
  const stream = await get("/mcp", { headers: { accept: "text/event-stream" } });
  if (stream.status !== 405)
    problem(`GET /mcp answered ${stream.status}, not 405 (no SSE stream without a session)`);
  const preflight = await get("/mcp", { method: "OPTIONS" });
  if (preflight.status !== 204 || preflight.headers.get("access-control-allow-origin") !== "*")
    problem("the preflight is not answered with open CORS");
});

await item("AI Catalog", async (problem) => {
  const { response, body } = await text("/.well-known/ai-catalog.json");
  if (response.status !== 200) return problem(`answered ${response.status}`);
  if (response.headers.get("access-control-allow-origin") !== "*") problem("no open CORS");
  const catalog = JSON.parse(body);
  if (typeof catalog.specVersion !== "string" || catalog.specVersion === "")
    problem("no specVersion");
  if (!catalog.host?.displayName || !catalog.host?.identifier)
    problem("no host displayName and identifier");
  if (!Array.isArray(catalog.entries) || catalog.entries.length === 0) return problem("no entries");
  for (const entry of catalog.entries) {
    if (!/^urn:air:[^:]+:[^:]+:[^:]+$/.test(entry.identifier ?? ""))
      problem(`identifier ${entry.identifier}`);
    if (!entry.displayName || !entry.type) problem(`${entry.identifier} lacks displayName or type`);
    if ("url" in entry === "data" in entry)
      problem(`${entry.identifier} must have exactly one of url and data`);
    if (entry.url) noteLink(entry.url, `ai-catalog ${entry.identifier}`);
  }
  if (!catalog.entries.some((entry) => entry.url === `${site}/mcp/server-card`))
    problem("the MCP server card is not in the catalog");
});

/** The files of a ustar archive. */
function untar(archive) {
  const files = new Map();
  let offset = 0;
  while (offset + 512 <= archive.length) {
    const header = archive.subarray(offset, offset + 512);
    if (header.every((byte) => byte === 0)) break;
    const name = header.subarray(0, 100).toString("utf8").replace(/\0.*$/s, "");
    const size = Number.parseInt(
      header.subarray(124, 136).toString("ascii").replace(/\0.*$/s, "").trim(),
      8,
    );
    const sum = header.reduce(
      (total, byte, index) => total + (index >= 148 && index < 156 ? 32 : byte),
      0,
    );
    if (sum !== Number.parseInt(header.subarray(148, 156).toString("ascii"), 8))
      throw new Error(`${name}: bad header checksum`);
    files.set(name, archive.subarray(offset + 512, offset + 512 + size).toString("utf8"));
    offset += 512 + Math.ceil(size / 512) * 512;
  }
  return files;
}

await item("Agent Skills index", async (problem) => {
  const { response, body } = await text("/.well-known/agent-skills/index.json");
  if (response.status !== 200) return problem(`answered ${response.status}`);
  const index = JSON.parse(body);
  if (index.$schema !== "https://schemas.agentskills.io/discovery/0.2.0/schema.json")
    problem(`$schema ${index.$schema}`);
  if (!Array.isArray(index.skills) || index.skills.length === 0) return problem("no skills");
  for (const skill of index.skills) {
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(skill.name) || skill.name.length > 64)
      problem(`name ${skill.name}`);
    if (!["skill-md", "archive"].includes(skill.type)) problem(`${skill.name}: type ${skill.type}`);
    if (!skill.description || skill.description.length > 1024)
      problem(`${skill.name}: description`);
    const url = new URL(skill.url, `${site}/.well-known/agent-skills/index.json`).href;
    const artifact = await get(url);
    if (artifact.status !== 200) {
      problem(`${skill.name}: ${skill.url} answered ${artifact.status}`);
      continue;
    }
    const bytes = Buffer.from(await artifact.arrayBuffer());
    if (skill.digest !== `sha256:${createHash("sha256").update(bytes).digest("hex")}`)
      problem(`${skill.name}: the digest does not match the artifact`);
    const files =
      skill.type === "archive"
        ? untar(gunzipSync(bytes))
        : new Map([["SKILL.md", bytes.toString("utf8")]]);
    for (const path of files.keys())
      if (path.includes("..") || path.startsWith("/"))
        problem(`${skill.name}: unsafe path ${path}`);
    const skillMd = files.get("SKILL.md");
    if (!skillMd) {
      problem(`${skill.name}: no SKILL.md at the archive root`);
      continue;
    }
    const front = /^---\n([\s\S]*?)\n---\n/.exec(skillMd)?.[1] ?? "";
    const name = /^name: (.+)$/m.exec(front)?.[1];
    const description = /^description: (.+)$/m.exec(front)?.[1];
    if (name !== skill.name) problem(`${skill.name}: SKILL.md names ${name}`);
    if (description === undefined || JSON.parse(description) !== skill.description)
      problem(`${skill.name}: SKILL.md's description differs from the index`);
    for (const match of skillMd.matchAll(/`(references\/[^`]+)`/g))
      if (!files.has(match[1]))
        problem(`${skill.name}: SKILL.md points at ${match[1]}, which is not in the archive`);
  }
});

await item("Personal Agent Protocol", async (problem) => {
  const { response, body } = await text("/.well-known/poppy.json");
  if (response.status !== 200) return problem(`answered ${response.status}`);
  if (!(response.headers.get("content-type") ?? "").startsWith("application/json"))
    problem(`content type ${response.headers.get("content-type")}`);
  const document = JSON.parse(body);
  if (document.protocol_version !== "1.0") problem(`protocol_version ${document.protocol_version}`);
  if (!document.organization?.name) problem("no organization name");
  if (document.organization?.domain !== new URL(site).host)
    problem(`organization.domain ${document.organization?.domain} is not ${new URL(site).host}`);
  if (!document.web && !document.apis && !document.agent) problem("none of web, apis, agent");
  if (document.auth) problem("an auth object, but the site has no sign-in");
});

await item("Search for Agents", async (problem) => {
  const endpoint = `${site}/.well-known/search?q={query}`;
  const { response, body } = await text("/.well-known/search?q=dialog%20focus");
  if (response.status !== 200) return problem(`answered ${response.status}`);
  if (!(response.headers.get("content-type") ?? "").startsWith("text/markdown"))
    problem(`content type ${response.headers.get("content-type")}`);
  if (!body.startsWith('# Search results for: "dialog focus"\n')) problem("no results heading");
  const sources = [...body.matchAll(/^- (?:Source|Markdown): (\S+)$/gm)].map((match) => match[1]);
  if (sources.length === 0) problem("no results for dialog");
  for (const source of sources) noteLink(source, "search results");
  if (!/^## 1\. Dialog/m.test(body)) problem("Dialog is not the first result for dialog focus");
  const empty = await get("/.well-known/search");
  await empty.body?.cancel();
  if (empty.status !== 400) problem(`no query answered ${empty.status}, not 400`);
  // Advertised in the HTML head and the Markdown front matter.
  const { body: html } = await text("/docs/tokens");
  if (!html.includes(`<meta name="agent:endpoint" content="${endpoint}"/>`))
    problem("the HTML head does not advertise the endpoint");
  if (!(twins.get("/docs/tokens.md") ?? "").includes(`\n  endpoint: "${endpoint}"\n`))
    problem("the Markdown front matter does not advertise the endpoint");
});

await item("WebMCP", async (problem) => {
  const { body: html } = await text("/");
  if (!html.includes("/webmcp.js") || !html.includes("registerTool"))
    problem("the page does not carry the WebMCP loader");
  const module = await text("/webmcp.js");
  if (module.response.status !== 200)
    return problem(`/webmcp.js answered ${module.response.status}`);
  // The module is not in the pages' JavaScript: only the loader in the HTML is.
  const chunks = join(docs, ".next", "static", "chunks");
  const walk = (dir) =>
    readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
      entry.isDirectory() ? walk(join(dir, entry.name)) : [join(dir, entry.name)],
    );
  for (const file of walk(chunks))
    if (file.endsWith(".js") && readFileSync(file, "utf8").includes("naturalLanguageProperties"))
      problem(`the WebMCP module is bundled into ${file.slice(docs.length + 1)}`);

  const dir = mkdtempSync(join(tmpdir(), "webmcp-"));
  try {
    const file = join(dir, "webmcp.mjs");
    writeFileSync(file, module.body);
    const { start, tools } = await import(pathToFileURL(file).href);
    const names = tools.map((tool) => tool.name);
    for (const required of ["search_components", "get_component", "get_example", "open_playground"])
      if (!names.includes(required)) problem(`no ${required} tool`);
    for (const name of names) {
      if (!/^[A-Za-z0-9_.-]{1,128}$/.test(name)) problem(`tool name ${name} is not valid WebMCP`);
      if (name !== "open_playground" && !toolNames.includes(name))
        problem(`${name} is not a tool of the MCP server`);
    }
    for (const shape of ["document", "toolManager", "navigator"]) {
      const registered = [];
      const assigned = [];
      const host = { registerTool: async (tool) => registered.push(tool) };
      const scope = {
        fetch: (url, init) => fetch(`${base}${url}`, init),
        location: { assign: (url) => assigned.push(url) },
        setTimeout: (callback) => callback(),
        ...(shape === "document" ? { document: { modelContext: host } } : {}),
        ...(shape === "toolManager" ? { toolManager: host } : {}),
        ...(shape === "navigator" ? { navigator: { modelContext: host } } : {}),
      };
      const result = await start(tools, scope);
      if (result.registered !== tools.length)
        problem(`${shape}: ${result.registered} of ${tools.length} registered`);
      const search = registered.find((tool) => tool.name === "search_components");
      if (shape === "toolManager" && !search?.naturalLanguageProperties?.outputSchema)
        problem("the specification's shape lacks naturalLanguageProperties.outputSchema");
      const found = await search?.execute({ query: "dialog" });
      if (!/Dialog/.test(found?.content?.[0]?.text ?? ""))
        problem(`${shape}: search_components did not reach /mcp`);
      const playground = registered.find((tool) => tool.name === "open_playground");
      await playground?.execute({ name: "button" });
      if (!assigned[0]?.startsWith("/playground?"))
        problem(`${shape}: open_playground did not open the playground`);
      else noteLink(assigned[0], "open_playground");
    }
    const none = await start(tools, { fetch, location: { assign() {} }, setTimeout });
    if (none.registered !== 0) problem("tools were registered with no API present");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

await item("internal links resolve", async (problem) => {
  // Each other language has its own index, and the default one points at it.
  const indexes = ["/llms.txt", ...prefixes.map((prefix) => `${prefix}/llms.txt`)];
  const main = (await text("/llms.txt")).body;
  for (const path of indexes.slice(1))
    if (!main.includes(`](${site}${path})`) && !main.includes(`](${path})`))
      problem(`/llms.txt does not point at ${path}`);
  for (const path of indexes) {
    const { body } = await text(path);
    for (const match of body.matchAll(/\]\(([^)\s]+)\)/g)) noteLink(match[1], path);
  }
  for (const href of catalogItems) noteLink(href, "api-catalog item");
  for (const [href, from] of links) {
    // The MCP endpoint takes POST only; the "remote MCP endpoint" item checks it.
    if (local(href) === "/mcp") continue;
    const response = await get(href);
    await response.body?.cancel();
    if (response.status !== 200) problem(`${href} (from ${from}) answered ${response.status}`);
  }
});

stopServer();
finish();
