import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { listRoutes } from "../routes";

const made: string[] = [];

/** A throwaway App Router tree: each path is a file to create, relative to the tree's root. */
function tree(files: string[]): string {
  const root = mkdtempSync(join(tmpdir(), "wui-routes-"));
  made.push(root);
  for (const file of files) {
    const full = join(root, file);
    mkdirSync(join(full, ".."), { recursive: true });
    writeFileSync(full, "");
  }
  return root;
}

afterEach(() => {
  for (const root of made.splice(0)) rmSync(root, { recursive: true, force: true });
});

describe("listRoutes", () => {
  it("lists every page as a URL path, sorted, the root included", () => {
    const root = tree(["page.tsx", "docs/tokens/page.mdx", "docs/page.mdx", "composer/page.tsx"]);
    expect(listRoutes(root)).toEqual(["/", "/composer", "/docs", "/docs/tokens"]);
  });

  it("takes only page files for routes", () => {
    const root = tree(["docs/page.mdx", "docs/layout.tsx", "docs/lib/helper.ts", "docs/page.css"]);
    expect(listRoutes(root)).toEqual(["/docs"]);
  });

  it("leaves a route group out of the path and keeps what is inside it", () => {
    const root = tree(["(marketing)/about/page.tsx"]);
    expect(listRoutes(root)).toEqual(["/about"]);
  });

  it("skips folders that have no single URL: private, slot and parameter folders", () => {
    const root = tree([
      "_parts/page.tsx",
      "@modal/page.tsx",
      "docs/[slug]/page.tsx",
      "docs/page.mdx",
    ]);
    expect(listRoutes(root)).toEqual(["/docs"]);
  });
});
