/*
 * The audits' own proof: each one is given a piece of markup broken on purpose and must report
 * it, and a sound piece beside it that it must leave alone. An audit that finds nothing proves
 * nothing until it is seen to find something. Runs in the `chromium` project (and the forced-colors
 * case in `chromium-forced-colors`): the pages, the harness and the audits are the real ones.
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import type { Page } from "@playwright/test";
import { engineMissing, expect, test, type Wui } from "./harness";

test.skip(({ browserName }) => engineMissing(browserName) !== undefined, "engine not installed");

/** Puts `html` on the page as a WeiUI component's markup and audits the page as a new state. */
async function audited(
  page: Page,
  wui: Wui,
  html: string,
  initial = false,
  prepare: () => Promise<void> = async () => {},
) {
  await wui.open("react");
  await prepare();
  await page.evaluate((markup) => {
    const host = document.createElement("div");
    host.setAttribute("data-wui-component", "proof");
    host.innerHTML = markup;
    document.body.append(host);
  }, html);
  await page.evaluate(
    (first) => window.__wuiHost?.({ kind: "audit", label: "proof", initial: first }),
    initial,
  );
  return [...wui.findings.keys()];
}

/** What reads the device's movement or position in space: the events and their sensor classes. */
const MOTION_INPUT =
  /devicemotion|deviceorientation|DeviceMotionEvent|DeviceOrientationEvent|\bnew (?:Accelerometer|Gyroscope|LinearAccelerationSensor|AbsoluteOrientationSensor|RelativeOrientationSensor)\b/;

const forced = (name: string) => name === "chromium-forced-colors";

test.describe("audits report what is broken on purpose", () => {
  test("focus: an element with its outline removed and nothing in its place", async ({
    page,
    wui,
  }) => {
    const keys = await audited(
      page,
      wui,
      `<button class="wui-button" style="outline: none">No ring</button>
       <button class="wui-button">Ring</button>`,
      true,
    );
    expect(keys).toContain('focus:no-indicator:button "No ring"');
    expect(keys).not.toContain('focus:no-indicator:button "Ring"');
  });

  test("focus: an indicator too faint to see (a tint, an outline under 3:1)", async ({
    page,
    wui,
  }, testInfo) => {
    test.skip(forced(testInfo.project.name), "colors are the system's when forced");
    const keys = await audited(
      page,
      wui,
      `<style>
         .proof-tint:focus-visible { outline: none; background-color: #f4f4f4; }
         .proof-faint:focus-visible { outline: 3px solid #e2e2e2; }
         .proof-frame:focus-within { outline: 3px solid #1d4ed8; }
         .proof-frame input { outline: none; border: 0; }
       </style>
       <div data-part="scroller" tabindex="0" style="outline: auto 1px Highlight" aria-label="Own ring" role="group">Browser's ring</div>
       <button class="wui-button proof-tint">Tint</button>
       <button class="wui-button proof-faint">Faint</button>
       <span class="wui-input proof-frame"><input class="wui-input" aria-label="Framed" /></span>`,
      true,
    );
    expect(keys).toContain('focus:no-indicator:button "Tint"');
    expect(keys).toContain('focus:no-indicator:button "Faint"');
    // The browser's own ring (`outline: auto`) is an indicator as it is.
    expect(keys).not.toContain('focus:no-indicator:group "Own ring"');
    // The frame around a field shows the field's focus: an ancestor's mark counts.
    expect(keys).not.toContain('focus:no-indicator:textbox "Framed"');
  });

  test("focus: with forced colors only an outline counts", async ({ page, wui }, testInfo) => {
    test.skip(!forced(testInfo.project.name), "the forced-colors project's case");
    const keys = await audited(
      page,
      wui,
      `<style>.proof-shadow:focus-visible { outline: none; box-shadow: 0 0 0 3px Highlight; }</style>
       <button class="wui-button proof-shadow">Shadow</button>
       <button class="wui-button">Ring</button>`,
      true,
    );
    expect(keys).toContain('focus:no-indicator:button "Shadow"');
    expect(keys).not.toContain('focus:no-indicator:button "Ring"');
  });

  test("focus: an element entirely under a fixed bar", async ({ page, wui }, testInfo) => {
    test.skip(forced(testInfo.project.name), "one project is enough");
    await audited(
      page,
      wui,
      `<div style="position: fixed; inset-block-start: 0; inset-inline: 0; block-size: 120px; z-index: 1; background: white">Bar</div>
       <button class="wui-button" style="position: absolute; inset-block-start: 40px; inset-inline-start: 40px">Under</button>
       <button class="wui-button" style="position: absolute; inset-block-start: 100px; inset-inline-start: 200px">Half under</button>`,
    );
    for (const name of ["Under", "Half under"]) {
      // A key first, so that the focus is keyboard focus; then what the driver does after every action.
      await page.keyboard.press("Shift");
      await page.evaluate((text) => {
        const button = Array.from(document.querySelectorAll("button")).find(
          (each) => each.textContent === text,
        );
        button?.focus({ preventScroll: true });
      }, name);
      await page.evaluate(() => window.__wui?.watchFocus("proof"));
    }
    await page.evaluate(() => window.__wuiHost?.({ kind: "collect" }));
    const keys = [...wui.findings.keys()];
    expect(keys).toContain('focus:obscured:button "Under"');
    expect(keys).not.toContain('focus:obscured:button "Half under"');
  });

  test("text spacing: text cut off, and text pushed out of its box", async ({
    page,
    wui,
  }, testInfo) => {
    test.skip(forced(testInfo.project.name), "one project is enough");
    const keys = await audited(
      page,
      wui,
      `<div data-part="cut" style="block-size: 20px; overflow: hidden; font-size: 16px; line-height: 20px">Cut off</div>
       <div data-part="out" style="block-size: 18px; inline-size: 80px; white-space: nowrap; font-size: 16px; line-height: 18px">Sticks out</div>
       <div data-part="grows" style="min-block-size: 20px; font-size: 16px; line-height: 20px">Grows</div>`,
    );
    expect(keys).toContain('text-spacing:clipped:div (proof cut) "Cut off"');
    expect(keys).toContain('text-spacing:spills:div (proof out) "Sticks out"');
    expect(keys.filter((key) => key.includes("Grows"))).toEqual([]);
    // And the page is as it was: the spacing is gone again.
    expect(
      await page.evaluate(
        () => getComputedStyle(document.querySelector('[data-part="grows"]')!).letterSpacing,
      ),
    ).toBe("normal");
  });

  test("non-text contrast: a faint field border, a faint thumb, a faint tick", async ({
    page,
    wui,
  }, testInfo) => {
    test.skip(forced(testInfo.project.name), "colors are the system's when forced");
    const keys = await audited(
      page,
      wui,
      `<style>
         .proof-switch { appearance: none; position: relative; inline-size: 36px; block-size: 20px; background: #767676; }
         .proof-switch::before { content: ""; position: absolute; inset: 2px; inline-size: 16px; background: #8a8a8a; }
         .proof-check { appearance: none; inline-size: 20px; block-size: 20px; border: 2px solid #e5e5e5; background: white; }
       </style>
       <input class="wui-input" aria-label="Faint field" style="border: 1px solid #e5e5e5; box-shadow: none; background: white" />
       <input class="wui-input" aria-label="Clear field" style="border: 1px solid #767676; background: white" />
       <input type="checkbox" role="switch" class="wui-switch__input proof-switch" aria-label="Faint thumb" />
       <input type="checkbox" class="wui-checkbox__input proof-check" aria-label="Faint box" />`,
    );
    expect(keys).toContain('non-text:boundary:textbox "Faint field"');
    expect(keys).not.toContain('non-text:boundary:textbox "Clear field"');
    expect(keys).toContain('non-text:wui-switch__input::before:switch "Faint thumb"');
    expect(keys).toContain('non-text:wui-checkbox__input:checkbox "Faint box"');
  });

  test("axe: a name without the visible text, a dialog and a tree item without a name", async ({
    page,
    wui,
  }, testInfo) => {
    test.skip(forced(testInfo.project.name), "one project is enough");
    const keys = await audited(
      page,
      wui,
      `<button class="wui-button" aria-label="Remove">Delete item</button>
       <div role="dialog"><p>Unnamed</p></div>
       <ul role="tree" aria-label="Files"><li role="treeitem" tabindex="0"></li></ul>`,
    );
    expect(keys).toContain("axe:label-content-name-mismatch");
    expect(keys).toContain("axe:aria-dialog-name");
    expect(keys).toContain("axe:aria-treeitem-name");
  });

  test("character keys: a page-wide shortcut on a bare letter", async ({ page, wui }, testInfo) => {
    test.skip(forced(testInfo.project.name), "one project is enough");
    const keys = await audited(page, wui, `<p data-part="text">Shortcuts</p>`, true, () =>
      page.evaluate(() => {
        document.addEventListener("keydown", (event) => {
          if (event.key === "k" && !event.ctrlKey && !event.metaKey)
            document.body.append(document.createElement("hr"));
        });
      }),
    );
    expect(keys.filter((key) => key.startsWith("char-keys:"))).toEqual(["char-keys:k"]);
  });

  test("motion: an animation that never ends and moves, with reduced motion asked for", async ({
    page,
    wui,
  }, testInfo) => {
    test.skip(forced(testInfo.project.name), "one project is enough");
    await wui.open("react");
    await page.evaluate(() => {
      const turning = document.createElement("div");
      turning.setAttribute("role", "status");
      turning.setAttribute("aria-label", "Turning");
      const pulsing = document.createElement("div");
      pulsing.setAttribute("role", "status");
      pulsing.setAttribute("aria-label", "Pulsing");
      document.body.append(turning, pulsing);
      turning.animate([{ transform: "rotate(0)" }, { transform: "rotate(360deg)" }], {
        duration: 800,
        iterations: Number.POSITIVE_INFINITY,
      });
      pulsing.animate([{ opacity: 1 }, { opacity: 0.4 }], {
        duration: 800,
        iterations: Number.POSITIVE_INFINITY,
      });
    });
    const moved = await page.evaluate(() => window.__wui?.takeMotion() ?? []);
    expect(moved).toEqual(['status "Turning" animates transform without end']);
  });

  test("source: no runtime reads device motion or orientation (WCAG 2.5.4)", ({
    page: _,
  }, testInfo) => {
    test.skip(forced(testInfo.project.name), "one project is enough");
    const root = fileURLToPath(new URL("../..", import.meta.url));
    const reads: string[] = [];
    const walk = (folder: string) => {
      for (const entry of readdirSync(folder, { withFileTypes: true })) {
        const path = join(folder, entry.name);
        if (entry.isDirectory()) {
          if (entry.name !== "node_modules" && entry.name !== "__tests__") walk(path);
        } else if (/\.(?:ts|tsx|js|mjs|vue|svelte)$/.test(entry.name)) {
          if (MOTION_INPUT.test(readFileSync(path, "utf8"))) reads.push(path);
        }
      }
    };
    for (const name of ["core", "react", "vue", "svelte", "elements", "a11y", "genui"])
      if (existsSync(join(root, name, "src"))) walk(join(root, name, "src"));
    expect(reads, "WeiUI must not be operated by moving or turning the device").toEqual([]);
    // And the pattern finds what it looks for.
    expect(MOTION_INPUT.test('window.addEventListener("devicemotion", shake)')).toBe(true);
  });

  test("axe: a style sheet that locks the orientation", async ({ page, wui }, testInfo) => {
    test.skip(forced(testInfo.project.name), "one project is enough");
    const keys = await audited(
      page,
      wui,
      `<style>@media (orientation: portrait) { html { transform: rotate(90deg); } }</style>
       <p data-part="text">Turned</p>`,
    );
    expect(keys).toContain("axe:css-orientation-lock");
  });
});
