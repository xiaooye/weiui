import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { checkBuild, htmlFileOf, mainText } from "../check-prerendered";

const made: string[] = [];
afterEach(() => {
  for (const root of made.splice(0)) rmSync(root, { recursive: true, force: true });
});

const GOOD = (text: string) =>
  `<html><head><title>Page — WeiUI</title><meta name="description" content="A description long enough to count."></head><body><main><script>x</script><h1>${text}</h1><p>${"words ".repeat(20)}</p></main></body></html>`;

/** A made-up `.next` and `public` with the given pages (route -> html). */
function build(pages: Record<string, string>, routes: string[]) {
  const root = mkdtempSync(join(tmpdir(), "wui-build-"));
  made.push(root);
  const app = join(root, ".next", "server", "app");
  mkdirSync(join(app, "docs"), { recursive: true });
  for (const [route, html] of Object.entries(pages))
    writeFileSync(join(app, htmlFileOf(route)), html);
  writeFileSync(
    join(app, "sitemap.xml.body"),
    routes.map((r) => `<loc>https://x.test${r}</loc>`).join(""),
  );
  writeFileSync(
    join(app, "robots.txt.body"),
    "User-agent: *\nAllow: /\n\nSitemap: https://x.test/sitemap.xml\n",
  );
  mkdirSync(join(root, "public"));
  writeFileSync(join(root, "public", "a.json"), "{}".repeat(10));
  return {
    nextDir: join(root, ".next"),
    publicDir: join(root, "public"),
    routes,
    siteUrl: "https://x.test",
    endpointMinimum: { "/a.json": 10 },
  };
}

describe("the prerendered build check", () => {
  it("passes a build whose pages have text, a title and a description", () => {
    const options = build({ "/": GOOD("Home"), "/docs": GOOD("Docs") }, ["/", "/docs"]);
    expect(checkBuild(options)).toEqual({ problems: [], pages: 2 });
  });

  it("finds an empty shell, a missing page, a missing title, a sitemap gap and a tiny endpoint", () => {
    const options = build(
      {
        "/": "<html><head></head><body><main></main></body></html>",
        "/docs": GOOD("Docs"),
      },
      ["/", "/docs", "/gone"],
    );
    const { problems } = checkBuild({
      ...options,
      endpointMinimum: { "/a.json": 1000, "/b.json": 1 },
    });
    expect(problems.join("\n")).toMatch(/\/: <main> holds 0 characters/);
    expect(problems.join("\n")).toMatch(/\/: no <title>/);
    expect(problems.join("\n")).toMatch(/\/gone: not prerendered/);
    expect(problems.join("\n")).toMatch(/\/a\.json: \d+ bytes/);
    expect(problems.join("\n")).toMatch(/\/b\.json: missing/);
  });

  it("requires the Composer's server-rendered content", () => {
    const options = build({ "/composer": GOOD("Something else") }, ["/composer"]);
    expect(checkBuild(options).problems.join("\n")).toMatch(
      /\/composer: its server-rendered content is missing/,
    );
  });

  it("reads the text of main only", () => {
    expect(mainText("<body>outside<main><style>a{}</style><b>in</b> side</main></body>")).toBe(
      "in side",
    );
    expect(mainText("<body>none</body>")).toBeUndefined();
  });
});
