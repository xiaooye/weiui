// The documentation's navigation: every documentation page is reachable from the sidebar, and the
// sidebar links to nothing that does not exist.
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import ui from "../../../../../packages/ui/package.json" with { type: "json" };
import { listRoutes } from "../routes";
import { siteConfig } from "../site-config";

const routes = listRoutes(join(import.meta.dirname, "../../app"));
const linked = new Set<string>(siteConfig.sidebarGroups.flatMap((g) => g.items.map((i) => i.href)));

describe("sidebar", () => {
  it("links to every documentation page", () => {
    const missing = routes.filter((r) => r.startsWith("/docs/") && !linked.has(r));
    expect(missing).toEqual([]);
  });

  it("links only to pages that exist", () => {
    const dead = [...linked].filter((href) => !routes.includes(href));
    expect(dead).toEqual([]);
  });

  it("is at the release version", () => {
    expect(siteConfig.version).toBe(ui.version);
  });
});
