import { expect, test } from "@playwright/test";

const ROUTES = [
  "/",
  "/docs/getting-started",
  "/docs/components",
  "/composer",
  "/playground",
  "/themes",
];

// Browsers with storage disabled throw SecurityError from the `window.localStorage` getter itself.
const STORAGE_ROUTES = ["/", "/docs/getting-started", "/docs/components/accordion", "/themes"];

for (const route of STORAGE_ROUTES) {
  test(`smoke: ${route} works with storage disabled`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => {
      errors.push(`pageerror: ${err.message}`);
    });
    await page.addInitScript(() => {
      for (const name of ["localStorage", "sessionStorage"] as const) {
        Object.defineProperty(window, name, {
          configurable: true,
          get() {
            throw new DOMException("The operation is insecure.", "SecurityError");
          },
        });
      }
    });

    await page.goto(route, { waitUntil: "domcontentloaded" });
    const toggle = page.getByRole("button", { name: /^Theme:/ }).first();
    await expect(toggle).toBeVisible();
    await page.waitForTimeout(1000);

    // system -> light -> dark: the choice applies for this page though it cannot be remembered.
    await toggle.click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
    await toggle.click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");

    if (route === "/docs/getting-started") {
      await page.getByRole("tab", { name: "yarn" }).first().click();
      await expect(page.getByRole("tab", { name: "yarn" }).first()).toHaveAttribute(
        "aria-selected",
        "true",
      );
    }
    if (route === "/docs/components/accordion") {
      const tabs = page.getByRole("tablist", { name: /Accordion/ }).first();
      await tabs.getByRole("tab").nth(1).click();
      await expect(tabs.getByRole("tab").nth(1)).toHaveAttribute("aria-selected", "true");
    }

    expect(errors, `Errors on ${route}: ${errors.join("\n")}`).toEqual([]);
  });
}

for (const route of ROUTES) {
  test(`smoke: ${route} loads without errors`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => {
      errors.push(`pageerror: ${err.message}`);
    });
    page.on("console", (msg) => {
      if (msg.type() !== "error") return;
      const text = msg.text();
      // Ignore Vercel Insights 404 and favicon 404 — environment noise.
      if (text.includes("_vercel/insights")) return;
      if (text.includes("favicon")) return;
      errors.push(`console.error: ${text}`);
    });

    await page.goto(route, { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(2000);

    expect(errors, `Errors on ${route}: ${errors.join("\n")}`).toEqual([]);
  });
}
