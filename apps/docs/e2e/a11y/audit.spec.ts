import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const pages = [
  { name: "landing", path: "/" },
  { name: "getting-started", path: "/docs/getting-started" },
  { name: "components-overview", path: "/docs/components" },
  { name: "button", path: "/docs/components/button" },
  { name: "input", path: "/docs/components/input" },
  { name: "data-display", path: "/docs/components/data-display" },
  { name: "layout", path: "/docs/components/layout" },
  { name: "feedback", path: "/docs/components/feedback" },
  { name: "navigation", path: "/docs/components/navigation" },
  { name: "typography", path: "/docs/components/typography" },
  { name: "overlays", path: "/docs/components/overlays" },
  { name: "form", path: "/docs/components/form" },
];

for (const page of pages) {
  test(`${page.name} page passes accessibility audit`, async ({ page: browserPage }) => {
    await browserPage.goto(page.path);
    await browserPage.waitForLoadState("networkidle");

    const results = await new AxeBuilder({ page: browserPage })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
      .analyze();

    expect(results.violations).toEqual([]);
  });
}

/** The theme builder in both languages, with the site light and dark (its preview has its own scheme). */
const themePages = [
  { name: "themes", path: "/themes" },
  { name: "themes-zh", path: "/zh/themes" },
];

for (const page of themePages) {
  for (const colorScheme of ["light", "dark"] as const) {
    test(`${page.name} page (${colorScheme}) passes accessibility audit`, async ({
      page: browserPage,
    }) => {
      await browserPage.emulateMedia({ colorScheme });
      await browserPage.goto(page.path);
      await browserPage.waitForLoadState("networkidle");

      const results = await new AxeBuilder({ page: browserPage })
        .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
        .analyze();

      expect(results.violations).toEqual([]);
    });
  }
}

test("themes page with a compact theme, the dark preview and the DTCG export passes accessibility audit", async ({
  page: browserPage,
}) => {
  await browserPage.goto("/themes?density=compact&radius=0");
  await browserPage.waitForLoadState("networkidle");
  await browserPage
    .getByRole("group", { name: "Preview scheme" })
    .getByRole("button", { name: "Dark" })
    .click();
  await browserPage.getByRole("tab", { name: "DTCG JSON" }).click();
  await expect(browserPage.locator('pre[data-export="dtcg-dark"]')).toBeVisible();

  const results = await new AxeBuilder({ page: browserPage })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
    .analyze();

  expect(results.violations).toEqual([]);
});
