import { expect, type Locator, type Page, test } from "@playwright/test";

/**
 * The theme builder in a real browser: the generated tokens reach the preview element and nothing
 * else, the tables and exports follow the inputs, the address reproduces the theme, and the theme
 * survives a change of language.
 */

const preview = (page: Page) => page.locator("[data-wui-theme-preview]");
const tokenOf = (target: Locator, name: string) =>
  target.evaluate(
    (element, token) => getComputedStyle(element).getPropertyValue(token).trim(),
    name,
  );
const pageToken = (page: Page, name: string) =>
  page.evaluate((token) => getComputedStyle(document.body).getPropertyValue(token).trim(), name);
const previewCss = (page: Page) =>
  page.locator("section:has([data-wui-theme-preview]) style").textContent();
const primaryRow = (page: Page) =>
  page.locator(
    'table[data-scheme="light"][data-kind="ui-text"] tr[data-fg="color.primary"][data-bg="color.background"]',
  );

async function setBrand(page: Page, label: string, value: string) {
  const brand = page.getByLabel(label, { exact: true });
  await brand.fill(value);
  await brand.press("Enter");
}

test.describe("theme builder", () => {
  test("a new brand color changes the preview's tokens and the table, not the page's", async ({
    page,
  }) => {
    await page.goto("/themes");
    const before = await tokenOf(preview(page), "--wui-color-primary");
    const pageBefore = await pageToken(page, "--wui-color-primary");
    const ratioBefore = await primaryRow(page).getAttribute("data-ratio");

    await setBrand(page, "Brand color", "#e11d48");

    await expect.poll(() => tokenOf(preview(page), "--wui-color-primary")).not.toBe(before);
    expect(await pageToken(page, "--wui-color-primary")).toBe(pageBefore);
    await expect(primaryRow(page)).not.toHaveAttribute("data-ratio", ratioBefore ?? "");
    await expect(page).toHaveURL(/[?&]brand=%23e11d48/);
    // Every pair still meets its target: the summary counts none below.
    await expect(page.locator("[data-failing]")).toHaveAttribute("data-failing", "0");
  });

  test("an invalid input shows createTheme's error and keeps the last valid theme", async ({
    page,
  }) => {
    await page.goto("/themes?brand=%23155dfc");
    const brand = page.getByLabel("Brand color", { exact: true });
    await expect(brand).toHaveValue("#155dfc");
    const css = await previewCss(page);

    await setBrand(page, "Brand color", "not a color");

    await expect(page.getByText(/createTheme: "brand" must be a CSS color/)).toBeVisible();
    await expect(brand).toHaveAttribute("aria-invalid", "true");
    expect(await previewCss(page)).toBe(css);
    await expect(page).toHaveURL(/[?&]brand=%23155dfc/);
  });

  test("the preview switches between light and dark on its own", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "light" });
    await page.goto("/themes");
    const light = await tokenOf(preview(page), "--wui-color-background");
    const pageBackground = await pageToken(page, "--wui-color-background");

    const dark = page.getByRole("group", { name: "Preview scheme" }).getByRole("button", {
      name: "Dark",
    });
    await dark.click();
    await expect(dark).toHaveAttribute("aria-pressed", "true");

    await expect(preview(page)).toHaveClass(/\bdark\b/);
    await expect.poll(() => tokenOf(preview(page), "--wui-color-background")).not.toBe(light);
    expect(await pageToken(page, "--wui-color-background")).toBe(pageBackground);
    expect(await page.evaluate(() => document.documentElement.classList.contains("dark"))).toBe(
      false,
    );
  });

  test("switches the export format and copies it, saying so", async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.goto("/themes?density=compact");
    await page.getByRole("tab", { name: "createTheme call" }).click();
    await page.getByRole("button", { name: "Copy code" }).click();

    const copied = await page.evaluate(() => navigator.clipboard.readText());
    expect(copied).toContain('"density": "compact"');
    expect(copied).toContain('import { createTheme, themeToCss } from "@wx-dev/ui/tokens";');
    await expect(page.locator("[aria-live]").filter({ hasText: "Code copied" })).toHaveCount(1);

    await page.getByRole("tab", { name: "CSS" }).click();
    await page.getByRole("button", { name: "Copy CSS" }).click();
    const css = await page.evaluate(() => navigator.clipboard.readText());
    expect(css).toContain("@layer wui-theme {");
    expect(css).toContain("--wui-spacing-4: 12px;");

    await page.getByRole("tab", { name: "DTCG JSON" }).click();
    await page.getByRole("button", { name: "Copy dark JSON" }).click();
    const dark = JSON.parse(await page.evaluate(() => navigator.clipboard.readText()));
    expect(dark.$description).toMatch(/^dark scheme of createTheme\(.*"density":"compact"/);
    expect(dark.spacing["4"]).toEqual({ $type: "dimension", $value: { value: 12, unit: "px" } });
    expect(dark.color.background.$type).toBe("color");
    await expect(
      page.locator("[aria-live]").filter({ hasText: "Dark DTCG JSON copied" }),
    ).toHaveCount(1);
  });

  test("a copied link opens the same theme", async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.goto("/themes");
    await setBrand(page, "Brand color", "oklch(0.6 0.2 150)");
    await page.getByRole("radio", { name: "Spacious" }).click();
    await page.getByRole("button", { name: "Copy link" }).click();
    const link = await page.evaluate(() => navigator.clipboard.readText());
    const css = await previewCss(page);
    const code = await page.locator('pre[data-export="code"]').textContent();

    const other = await context.newPage();
    await other.goto(link);
    await expect.poll(() => previewCss(other)).toBe(css);
    expect(await other.locator('pre[data-export="code"]').textContent()).toBe(code);
  });

  test("the theme survives a change of language, both ways", async ({ page }) => {
    await page.goto("/themes?brand=%23e11d48&density=spacious");
    await expect(page.getByLabel("Brand color", { exact: true })).toHaveValue("#e11d48");
    const css = await previewCss(page);

    await page.getByRole("button", { name: /^Language: English/ }).click();
    await page.getByRole("menuitemradio", { name: "简体中文" }).click();
    await expect(page).toHaveURL(/\/zh\/themes\?brand=%23e11d48&density=spacious$/);
    await expect(page.locator("html")).toHaveAttribute("lang", "zh-CN");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("主题生成器");
    await expect(page.getByLabel("品牌色", { exact: true })).toHaveValue("#e11d48");
    await expect.poll(() => previewCss(page)).toBe(css);

    await page.getByRole("button", { name: /^当前语言：简体中文/ }).click();
    await page.getByRole("menuitemradio", { name: "English" }).click();
    await expect(page).toHaveURL(/\/themes\?brand=%23e11d48&density=spacious$/);
    await expect.poll(() => previewCss(page)).toBe(css);
  });

  // The builder keeps the address in step with `history.replaceState` and handles no `popstate`:
  // back and forward are the browser's own, so these use real navigations, not synthetic events.
  test("back and forward restore each address's theme", async ({ page }) => {
    // Compile both routes once, so the steps below do not wait on a first-visit build.
    await page.goto("/themes");
    await page.goto("/docs/getting-started");

    await page.goto("/themes?brand=%23e11d48");
    await expect(page.getByLabel("Brand color", { exact: true })).toHaveValue("#e11d48");
    await expect.poll(() => previewCss(page)).not.toBeNull();
    const first = await previewCss(page);

    await page.goto("/themes?brand=%2316a34a&density=spacious");
    const brand = page.getByLabel("Brand color", { exact: true });
    await expect(brand).toHaveValue("#16a34a");
    await expect(page.getByRole("radio", { name: "Spacious" })).toBeChecked();
    await expect.poll(() => previewCss(page)).not.toBe(first);
    const second = await previewCss(page);

    await page.goBack();
    await expect(page).toHaveURL(/\/themes\?brand=%23e11d48$/);
    await expect(page.getByLabel("Brand color", { exact: true })).toHaveValue("#e11d48");
    await expect(page.getByRole("radio", { name: "Spacious" })).not.toBeChecked();
    await expect.poll(() => previewCss(page)).toBe(first);

    await page.goForward();
    await expect(page).toHaveURL(/\/themes\?brand=%2316a34a&density=spacious$/);
    await expect(page.getByLabel("Brand color", { exact: true })).toHaveValue("#16a34a");
    await expect(page.getByRole("radio", { name: "Spacious" })).toBeChecked();
    await expect.poll(() => previewCss(page)).toBe(second);
  });

  test("leaving the builder and coming back with the browser's back keeps the edited theme", async ({
    page,
  }) => {
    // Compile both routes once, so the steps below do not wait on a first-visit build.
    await page.goto("/docs/getting-started");
    await page.goto("/themes");

    // Two edits, each written to the address.
    await setBrand(page, "Brand color", "#e11d48");
    await page.getByRole("radio", { name: "Spacious" }).click();
    await expect(page).toHaveURL(/\/themes\?brand=%23e11d48&density=spacious$/);
    const css = await previewCss(page);

    await page.locator('a[href="/docs/getting-started"]').first().click();
    await expect(page).toHaveURL(/\/docs\/getting-started$/);

    await page.goBack();
    await expect(page).toHaveURL(/\/themes\?brand=%23e11d48&density=spacious$/);
    await expect(page.getByLabel("Brand color", { exact: true })).toHaveValue("#e11d48");
    await expect(page.getByRole("radio", { name: "Spacious" })).toBeChecked();
    await expect.poll(() => previewCss(page)).toBe(css);

    await page.goForward();
    await expect(page).toHaveURL(/\/docs\/getting-started$/);
    await page.goBack();
    await expect(page.getByLabel("Brand color", { exact: true })).toHaveValue("#e11d48");
    await expect.poll(() => previewCss(page)).toBe(css);
  });
});
