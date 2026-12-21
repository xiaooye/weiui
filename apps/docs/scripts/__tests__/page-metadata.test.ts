import { readdirSync, readFileSync, statSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { describe, expect, it } from "vitest";
import remarkPageMetadata, { summarize } from "../remark-page-metadata.mjs";

const PAGES = join(process.cwd(), "src", "app", "(en)");

/** MDX's compiler, which the app only reaches through its loader. */
async function compiler(): Promise<(source: string) => Promise<string>> {
  const require = createRequire(import.meta.url);
  const fromLoader = createRequire(require.resolve("@mdx-js/loader"));
  const entry = fromLoader.resolve("@mdx-js/mdx");
  const { compile } = (await import(pathToFileURL(entry).href)) as {
    compile: (source: string, options: object) => Promise<unknown>;
  };
  return async (source) => String(await compile(source, { remarkPlugins: [remarkPageMetadata] }));
}

function mdxPages(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) return mdxPages(full);
    return name === "page.mdx" ? [full] : [];
  });
}

describe("page metadata for crawlers", () => {
  it("gives every MDX page a title and a description of its own", async () => {
    const compile = await compiler();
    const bad: string[] = [];
    const seenTitles = new Map<string, string>();
    for (const file of mdxPages(PAGES)) {
      const code = await compile(readFileSync(file, "utf8"));
      const field = (name: string) => {
        const quoted = new RegExp(`${name}: ("(?:[^"\\\\]|\\\\.)*")`).exec(code)?.[1];
        return quoted ? (JSON.parse(quoted) as string) : undefined;
      };
      const parsed = { title: field("title"), description: field("description") };
      const where = file.slice(PAGES.length + 1);
      if (!parsed.title?.endsWith("WeiUI")) bad.push(`${where}: title ${parsed.title}`);
      if (!parsed.description || parsed.description.length < 20)
        bad.push(`${where}: description ${parsed.description}`);
      if (parsed.title && seenTitles.has(parsed.title))
        bad.push(`${where}: the title of ${seenTitles.get(parsed.title)} too`);
      seenTitles.set(parsed.title ?? "", where);
    }
    expect(bad).toEqual([]);
  }, 120_000);

  it("keeps a page's own metadata", async () => {
    const compile = await compiler();
    const code = await compile(
      'export const metadata = { title: "Mine" };\n\n# Other\n\nA paragraph long enough to describe.\n',
    );
    expect(code.match(/const metadata/g)).toHaveLength(1);
    expect(code).toContain("Mine");
  });

  it("summarizes at a word or a sentence", () => {
    expect(summarize("Short one.")).toBe("Short one.");
    const long = `${"word ".repeat(60)}end`;
    expect(summarize(long).length).toBeLessThanOrEqual(162);
    expect(summarize(long).endsWith("…")).toBe(true);
    expect(
      summarize(
        `${"a ".repeat(50)}done. And then a second sentence that runs long enough to be cut off.`,
      ),
    ).toMatch(/done\.$/);
  });
});
