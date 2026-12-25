import { expect, type Page, test } from "@playwright/test";

/**
 * WCAG 2.2, 2.4.11 Focus Not Obscured (AA): the sticky header must not cover the control that has
 * the keyboard focus, and an anchor jump must not leave its heading behind the header. The header
 * is `position: sticky`, so the browser treats a control right under it as already in view unless
 * the root keeps a `scroll-padding-block-start` for it.
 */

const viewports = [
  { name: "desktop", size: { width: 1280, height: 800 } },
  { name: "mobile", size: { width: 390, height: 844 } },
] as const;

const pages = [
  { name: "landing", path: "/" },
  { name: "component page", path: "/docs/components/button" },
] as const;

const tabbable =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/** The header's box, and the top edge of what has the focus, in the viewport. */
async function geometry(page: Page) {
  return page.evaluate(() => {
    const header = document.querySelector(".wui-docs-app-bar");
    const active = document.activeElement;
    if (!header || !active) return null;
    return {
      headerTop: header.getBoundingClientRect().top,
      headerBottom: header.getBoundingClientRect().bottom,
      activeTop: active.getBoundingClientRect().top,
      activeBottom: active.getBoundingClientRect().bottom,
      scroll: `${Math.round(window.scrollY)}/${Math.round(document.documentElement.scrollHeight - innerHeight)}`,
      activeLabel: `${active.tagName.toLowerCase()}${active.id ? `#${active.id}` : ""} ${(active.textContent ?? "").trim().slice(0, 30)}`,
    };
  });
}

for (const viewport of viewports) {
  test.describe(`${viewport.name} viewport`, () => {
    test.use({ viewport: viewport.size });

    for (const target of pages) {
      for (const direction of ["Shift+Tab", "Tab"] as const) {
        test(`${target.name}: ${direction} to a control under the header does not leave it hidden`, async ({
          page,
        }) => {
          await page.goto(target.path);
          await page.waitForLoadState("networkidle");
          // The page jumps, not glides, so the scroll below is exactly where it says.
          await page.waitForTimeout(500); // hydration and fonts settle, so nothing moves under the scroll
          await page.addStyleTag({ content: "html { scroll-behavior: auto !important; }" });

          // Pick a visible control well below the first screen with a tabbable neighbour on the side
          // the key comes from; put it half-way under the header; focus the neighbour without
          // scrolling; the key press is the action under test.
          const picked = await page.evaluate(
            ({ selector, back }) => {
              const header = document.querySelector(".wui-docs-app-bar");
              if (!header) return null;
              const headerHeight = header.getBoundingClientRect().height;
              const all = [...document.querySelectorAll<HTMLElement>(selector)].filter(
                (element) => {
                  const box = element.getBoundingClientRect();
                  return (
                    element.tabIndex >= 0 &&
                    box.width > 0 &&
                    box.height > 0 &&
                    !header.contains(element) &&
                    // Closed details can expose nonempty boxes for links that cannot take focus.
                    element.checkVisibility({ visibilityProperty: true }) &&
                    !element.closest("[inert]")
                  );
                },
              );
              const index = all.findIndex(
                (element, at) =>
                  at > 0 &&
                  at < all.length - 1 &&
                  element.getBoundingClientRect().top + window.scrollY > 1000,
              );
              if (index < 0) return null;
              const element = all[index] as HTMLElement;
              const neighbour = all[back ? index + 1 : index - 1] as HTMLElement;
              window.scrollTo(
                0,
                element.getBoundingClientRect().top + window.scrollY - headerHeight / 2,
              );
              neighbour.focus({ preventScroll: true });
              return { index, label: element.outerHTML.slice(0, 80) };
            },
            { selector: tabbable, back: direction === "Shift+Tab" },
          );
          expect(picked, "a control below the first screen").not.toBeNull();

          await page.keyboard.press(direction);
          await page.waitForTimeout(800);

          const found = await geometry(page);
          expect(found).not.toBeNull();
          if (!found) return;
          // The focus moved to the control that was put under the header, not past it.
          expect(
            found.activeTop,
            `${found.activeLabel}: top ${found.activeTop}, scroll ${found.scroll}, header bottom ${found.headerBottom}`,
          ).toBeGreaterThanOrEqual(found.headerBottom);
        });
      }
    }

    test("an anchor jump puts the heading below the header", async ({ page }) => {
      await page.goto("/docs/components/button");
      await page.waitForLoadState("networkidle");
      const ids = await page.evaluate(() =>
        [...document.querySelectorAll(".wui-docs-prose h2[id], .wui-docs-prose h3[id]")]
          .map((heading) => heading.id)
          .slice(1, 5),
      );
      expect(ids.length, "headings with an id").toBeGreaterThan(0);

      for (const id of ids) {
        await page.goto(`/docs/components/button#${id}`);
        await page.waitForLoadState("networkidle");
        await expect
          .poll(
            async () =>
              page.evaluate((anchor) => {
                const header = document.querySelector(".wui-docs-app-bar");
                const heading = document.getElementById(anchor);
                if (!header || !heading) return Number.NaN;
                return heading.getBoundingClientRect().top - header.getBoundingClientRect().bottom;
              }, id),
            { message: `#${id}: heading top minus header bottom` },
          )
          .toBeGreaterThanOrEqual(0);
      }
    });

    test("a table-of-contents link puts its heading below the header", async ({ page }) => {
      await page.goto("/docs/components/button");
      await page.waitForLoadState("networkidle");
      const links = page.locator(".wui-docs-toc__link");
      test.skip((await links.count()) === 0 || !(await links.first().isVisible()), "no TOC here");
      const link = links.nth(Math.min(2, (await links.count()) - 1));
      const href = (await link.getAttribute("href")) ?? "";
      await link.click();
      await expect
        .poll(
          async () =>
            page.evaluate((hash) => {
              const header = document.querySelector(".wui-docs-app-bar");
              const heading = document.getElementById(hash.slice(1));
              if (!header || !heading) return Number.NaN;
              return heading.getBoundingClientRect().top - header.getBoundingClientRect().bottom;
            }, href),
          { message: `${href}: heading top minus header bottom` },
        )
        .toBeGreaterThanOrEqual(0);
    });
  });
}
