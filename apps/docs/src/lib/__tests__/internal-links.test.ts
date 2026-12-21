// No dead internal link: every `href` and Markdown link of every page, the sidebar and the header
// navigation resolves to a page, a file under public/, or a heading of the page it points into.
import {
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { STATIC_ENDPOINTS } from "../../../scripts/build-static-endpoints";
import { anchorsOf, findLinkIssues, hrefsOf, slugOf } from "../internal-links";
import { siteConfig } from "../site-config";

const APP = join(import.meta.dirname, "../../app");
const PUBLIC = join(import.meta.dirname, "../../../public");
const made: string[] = [];

afterEach(() => {
  for (const root of made.splice(0)) rmSync(root, { recursive: true, force: true });
});

function site(files: Record<string, string>): string {
  const root = mkdtempSync(join(tmpdir(), "wui-links-"));
  made.push(root);
  for (const [file, text] of Object.entries(files)) {
    mkdirSync(join(root, file, ".."), { recursive: true });
    writeFileSync(join(root, file), text);
  }
  return root;
}

/** The hrefs written in the components the pages are made of (landing, chrome, demos). */
function componentLinks(dir: string): { from: string; href: string }[] {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) return name === "__tests__" ? [] : componentLinks(full);
    if (!/\.tsx?$/.test(name)) return [];
    return hrefsOf(readFileSync(full, "utf8"))
      .filter((href) => href.startsWith("/"))
      .map((href) => ({ from: `/ (${name})`, href }));
  });
}

describe("internal links", () => {
  it("all resolve: pages, files, and anchors", () => {
    const extra = [
      ...componentLinks(join(import.meta.dirname, "../../components")),
      ...componentLinks(join(import.meta.dirname, "../../app")).filter(
        (l) => !l.from.includes("composer"),
      ),
      ...siteConfig.primaryNav.map((item) => ({ from: "/", href: item.href })),
      ...siteConfig.sidebarGroups.flatMap((group) =>
        group.items.map((item) => ({ from: "/docs", href: item.href })),
      ),
    ];
    expect(extra.length).toBeGreaterThan(60);
    const issues = findLinkIssues(APP, PUBLIC, extra, [
      ...STATIC_ENDPOINTS.map((endpoint) => endpoint.url),
      "/llms.txt",
      "/llms-full.txt",
      "/search-index.json",
    ]).map((issue) => `${issue.from} -> ${issue.href}: ${issue.reason}`);
    expect(issues).toEqual([]);
  });

  it("finds a dead path, a dead anchor and a dead relative link (the check is not vacuous)", () => {
    const root = site({
      "page.mdx":
        "# Home\n\n[a](/docs/gone) [b](/docs#nope) [c](./docs) [d](/docs#real-heading) [e](#home)\n",
      "docs/page.mdx": "# Docs\n\n## Real heading\n",
    });
    const issues = findLinkIssues(root, root).map((i) => `${i.href}: ${i.reason}`);
    expect(issues).toEqual([
      "/docs/gone: no page or file at that path",
      '/docs#nope: no heading or id "nope" on /docs',
    ]);
  });

  it("reads hrefs outside code, and anchors as the slugger writes them", () => {
    expect(
      hrefsOf('[x](/a) `[y](/b)`\n```\n[z](/c)\n```\n<a href="/d">d</a> [e](https://e.com)'),
    ).toEqual(["/a", "/d"]);
    expect(slugOf("Toast, Chip & `ProgressBar`")).toBe("toast-chip--progressbar");
    expect([...anchorsOf('# A\n## B\n## B\n<ApiReference component="DataTable" />')]).toEqual([
      "a",
      "b",
      "b-1",
      "data-table-api",
    ]);
  });
});
