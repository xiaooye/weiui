// The search index and the navigation cover the whole site: every page is in the index, every
// component the registry knows is findable by name, and no entry is untitled or points nowhere.
import { join } from "node:path";
import { componentRegistry } from "@weiui/core/registry";
import { describe, expect, it } from "vitest";
import { findLinkIssues } from "../internal-links";
import { listRoutes } from "../routes";
import { buildSearchIndex } from "../search-index";

const APP = join(import.meta.dirname, "../../app");
const entries = buildSearchIndex();

describe("search index", () => {
  it("has an entry for every page of the site", () => {
    const indexed = new Set(entries.map((entry) => entry.href.split("#")[0]));
    expect(listRoutes(APP).filter((route) => !indexed.has(route))).toEqual([]);
  });

  it("titles every entry", () => {
    expect(entries.filter((entry) => !entry.title || entry.title === "Untitled")).toEqual([]);
  });

  it("finds every component of the registry by its name", () => {
    const titles = new Set(entries.map((entry) => entry.title));
    expect(componentRegistry.map((c) => c.name).filter((name) => !titles.has(name))).toEqual([]);
  });

  it("points only at pages and headings that exist", () => {
    const links = entries.map((entry) => ({ from: "/search", href: entry.href }));
    expect(findLinkIssues(APP, join(APP, "..", "..", "public"), links)).toEqual([]);
  });
});
