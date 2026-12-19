/*
 * Where an anchored overlay ends up when its side has no room, measured in the browser: a tooltip
 * whose trigger sits at the top edge of the viewport opens below it instead of over it, so it
 * neither covers the trigger nor takes its click (WCAG 1.4.13: the content must not hide what it
 * describes). And it says which side it is on (`data-side`), with its arrow on the edge that faces
 * the trigger, also when the browser flipped it. Chromium places it with CSS anchor positioning, Firefox and WebKit by measuring
 * (`packages/core/src/layer.ts`); every runtime's tooltip is tried on each.
 *
 * And where a switch's track labels are drawn: the word for its state on its track, set as the
 * stylesheet sets it (upper case), the other one not shown — whichever runtime wrote the markup.
 *
 * And that what is closed (an overlay, a collapsed panel, a tab panel not shown) is not drawn,
 * not in the accessibility tree, and not reached by Tab, whichever runtime keeps it on the page.
 */
import { expect, type Page, test } from "@playwright/test";

const RUNTIMES = ["react", "vue", "svelte", "elements"] as const;

type Box = { left: number; top: number; right: number; bottom: number };

/** Opens the tooltip fixture with its trigger `top` pixels from the viewport's top edge. */
async function open(page: Page, runtime: string, top: number) {
  await page.goto(`/${runtime}.html?fixture=tooltip`);
  const save = page.getByRole("button", { name: "Save" });
  await save.waitFor();
  // The page's own spacing is taken away, so the trigger is where the test puts it.
  await save.evaluate((trigger, offset) => {
    for (let node: HTMLElement | null = trigger as HTMLElement; node; node = node.parentElement) {
      node.style.margin = "0";
      node.style.padding = "0";
    }
    document.body.style.paddingTop = `${offset}px`;
    document.body.style.paddingInlineStart = "200px";
  }, top);
  const box = await save.boundingBox();
  if (box === null) throw new Error("the trigger has no box");
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  const tooltip = page.getByRole("tooltip", { name: "Save changes" });
  await tooltip.waitFor();
  // Placed by the browser or after a measurement: either way within a frame or two.
  await page.evaluate(
    () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))),
  );
  const boxes = await page.evaluate(() => {
    const read = (element: Element) => {
      const { left, top, right, bottom } = element.getBoundingClientRect();
      return { left, top, right, bottom };
    };
    const trigger = Array.from(document.querySelectorAll("button")).find(
      (button) => button.textContent?.trim() === "Save",
    ) as Element;
    const content = document.querySelector('[role="tooltip"]') as Element;
    const at = read(trigger);
    const hit = document.elementFromPoint((at.left + at.right) / 2, (at.top + at.bottom) / 2);
    const arrow = content.querySelector('[data-part="arrow"]');
    return {
      trigger: at,
      content: read(content),
      hitsTrigger: trigger.contains(hit),
      side: content.getAttribute("data-side"),
      arrow: arrow === null ? null : read(arrow),
    };
  });
  return { ...boxes, save, tooltip } as {
    trigger: Box;
    content: Box;
    hitsTrigger: boolean;
    side: string | null;
    arrow: Box | null;
    save: typeof save;
    tooltip: typeof tooltip;
  };
}

const overlap = (a: Box, b: Box) =>
  a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;

for (const runtime of RUNTIMES) {
  test(`${runtime} tooltip: with room above, it opens above its trigger`, async ({ page }) => {
    const { trigger, content, side, arrow } = await open(page, runtime, 200);
    expect(content.bottom, "the tooltip's bottom edge").toBeLessThanOrEqual(trigger.top);
    expect(side, "the side it says it is on").toBe("top");
    // An arrow, where the fixture renders one, straddles the edge that faces the trigger.
    if (arrow !== null) {
      expect(arrow.top, "the arrow's top").toBeLessThan(content.bottom);
      expect(arrow.bottom, "the arrow's bottom").toBeGreaterThan(content.bottom);
    }
    expect(overlap(trigger, content), "covers its trigger").toBe(false);
  });

  test(`${runtime} tooltip: at the top edge it flips below, and the trigger takes the click`, async ({
    page,
  }) => {
    const { trigger, content, hitsTrigger, save, side, arrow } = await open(page, runtime, 0);
    expect(side, "the side it says it is on, flipped").toBe("bottom");
    if (arrow !== null) {
      expect(arrow.top, "the arrow's top").toBeLessThan(content.top);
      expect(arrow.bottom, "the arrow's bottom").toBeGreaterThan(content.top);
    }
    expect(trigger.top, "the trigger is at the top edge").toBeLessThan(1);
    expect(content.top, "the tooltip's top edge").toBeGreaterThanOrEqual(trigger.bottom);
    expect(content.top, "inside the viewport").toBeGreaterThanOrEqual(0);
    expect(overlap(trigger, content), "covers its trigger").toBe(false);
    expect(hitsTrigger, "a press at the trigger's middle lands on the trigger").toBe(true);
    // A real click: Playwright refuses it when another element would take it, and then waits out
    // the timeout. Ten seconds, not two: with every worker busy WebKit has been seen to need more
    // than two for a click nothing was in the way of (2 of 96 runs; never alone).
    await save.click({ timeout: 10_000 });
  });
}

/*
 * A menu open at first (`defaultOpen`), its menu button the runtime's own or (React's and Vue's
 * `asChild`, Svelte's `child` snippet) the runtime's Button standing in for it: the menu is placed
 * against that button from the first frame — below it, at its start, the menu's gap between —
 * and nothing on the page throws (an anchor that is not an element, a component instead of the
 * element it renders, has thrown in `ResizeObserver.observe`).
 */
for (const runtime of RUNTIMES)
  for (const fixture of ["menu-open-initially", "menu-open-initially-as-child"])
    test(`${runtime} ${fixture}: the menu is placed below its menu button`, async ({ page }) => {
      const errors: string[] = [];
      page.on("pageerror", (error) => errors.push(error.message));
      await page.goto(`/${runtime}.html?fixture=${fixture}`);
      const menu = page.getByRole("menu", { name: "Actions" });
      await menu.waitFor();
      await page.evaluate(
        () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))),
      );
      const placed = await page.evaluate(() => {
        const read = (element: Element) => {
          const { left, top, right, bottom } = element.getBoundingClientRect();
          return { left, top, right, bottom };
        };
        const content = document.querySelector('[role="menu"]') as HTMLElement;
        const trigger = document.querySelector('[aria-haspopup="menu"]') as Element;
        return {
          trigger: read(trigger),
          content: read(content),
          position: content.getAttribute("data-wui-position"),
          shown: content.matches("[popover]") ? content.matches(":popover-open") : true,
        };
      });
      expect(errors, "errors on the page").toEqual([]);
      expect(placed.shown, "the menu is shown (in the top layer, where it is one)").toBe(true);
      expect(placed.position, "how it is placed").toMatch(/^(anchor|measured)$/);
      expect(placed.content.top, "the menu's top edge").toBeGreaterThanOrEqual(
        placed.trigger.bottom,
      );
      // The menu's gap is 4 pixels.
      expect(placed.content.top - placed.trigger.bottom, "the gap").toBeLessThanOrEqual(5);
      expect(
        Math.abs(placed.content.left - placed.trigger.left),
        "aligned at its start",
      ).toBeLessThan(1);
    });

/*
 * A modal dialog open at first (`defaultOpen`) is modal from the first frame: in the top layer
 * (`:modal`), the page behind it inert. A dialog the page moves after showing it (its fallback's
 * place left once the top layer is known) is taken out of the top layer by the browser, and
 * stays drawn, `open`, but no longer modal.
 */
for (const runtime of RUNTIMES)
  test(`${runtime} dialog-open-initially: the dialog is modal in the top layer`, async ({
    page,
  }) => {
    await page.goto(`/${runtime}.html?fixture=dialog-open-initially`);
    const dialog = page.getByRole("dialog", { name: "Edit profile" });
    await dialog.waitFor();
    await page.evaluate(
      () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))),
    );
    const modal = await page.evaluate(() => {
      const content = document.querySelector('[role="dialog"]') as Element;
      return content.localName === "dialog" ? content.matches(":modal") : null;
    });
    expect(modal, "the dialog is in the top layer, modal").toBe(true);
  });

/** The switch of `switch-track-labels`, its track's box, and how each of its track labels is drawn. */
async function trackLabels(page: Page) {
  return page.evaluate(() => {
    const input = document.querySelector('[role="switch"]') as Element;
    const track = input.getBoundingClientRect();
    const label = (text: string) => {
      const holder = Array.from(input.closest(".wui-switch")?.querySelectorAll("*") ?? []).find(
        (each) => each.children.length === 0 && each.textContent?.trim() === text,
      ) as Element;
      const style = getComputedStyle(holder);
      const box = holder.getBoundingClientRect();
      return {
        transform: style.textTransform,
        shown: Number(style.opacity) > 0,
        onTrack:
          box.left >= track.left - 1 &&
          box.right <= track.right + 1 &&
          box.top >= track.top - 1 &&
          box.bottom <= track.bottom + 1,
      };
    };
    return { on: label("on"), off: label("off") };
  });
}

for (const runtime of RUNTIMES)
  test(`${runtime} switch: its track labels are drawn on its track, in upper case, one at a time`, async ({
    page,
  }) => {
    await page.goto(`/${runtime}.html?fixture=switch-track-labels`);
    const dark = page.getByRole("switch", { name: "Dark mode" });
    await dark.waitFor();
    const off = await trackLabels(page);
    expect(off.off, "the off label while off").toEqual({
      transform: "uppercase",
      shown: true,
      onTrack: true,
    });
    expect(off.on.transform, "the on label's case").toBe("uppercase");
    expect(off.on.shown, "the on label shown while off").toBe(false);
    await dark.click();
    await expect(dark).toBeChecked();
    const on = await trackLabels(page);
    expect(on.on, "the on label while on").toEqual({
      transform: "uppercase",
      shown: true,
      onTrack: true,
    });
    expect(on.off.shown, "the off label shown while on").toBe(false);
  });

/*
 * What is closed is out of reach (WCAG 1.3.1, 2.4.3, 4.1.2): an overlay that is closed, a panel
 * that is collapsed, a tab panel that is not the current one — at first, and again after it was
 * opened and closed — is not drawn, not in the accessibility tree (Playwright's, from the
 * browser's own computed style: what `hidden` beside a `display` rule, `inert` or `aria-hidden`
 * leave there), and Tab passes over it. A runtime may keep it on the page (Elements' content is
 * the consumer's markup; a native `<dialog>` or `popover` stays in the DOM): the guarantee is the
 * same. Opened in between, it is drawn, so the check looks at the right thing.
 */
interface Closable {
  readonly fixture: string;
  /** Text that only the closed part holds: not drawn, not in the accessibility tree, while closed. */
  readonly text: string;
  /** A role only the closed part has: none in the accessibility tree while closed. */
  readonly role?: Parameters<Page["getByRole"]>[0];
  readonly open: (page: Page) => Promise<void>;
  readonly close: (page: Page) => Promise<void>;
}

const press = (role: Parameters<Page["getByRole"]>[0], name: string | RegExp) => (page: Page) =>
  page.getByRole(role, { name }).click();
/** The text, matched in case and anywhere in an element's text. */
const textOf = (page: Page, text: string) =>
  page.getByText(new RegExp(text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
const pressEscape = (page: Page) => page.keyboard.press("Escape");

const CLOSABLE: readonly Closable[] = [
  // Overlays, rendered only while open.
  {
    fixture: "dialog",
    text: "Change your name, then save.",
    role: "dialog",
    open: press("button", "Edit profile"),
    close: pressEscape,
  },
  {
    fixture: "drawer",
    text: "Search",
    role: "dialog",
    open: press("button", "Filters"),
    close: pressEscape,
  },
  {
    fixture: "popover",
    text: "Width",
    role: "dialog",
    open: press("button", "Settings"),
    close: pressEscape,
  },
  {
    fixture: "menu",
    text: "Duplicate",
    role: "menu",
    open: press("button", "Actions"),
    close: pressEscape,
  },
  {
    fixture: "tooltip",
    text: "Save changes",
    role: "tooltip",
    open: (page) => page.getByRole("button", { name: "Save" }).focus(),
    close: pressEscape,
  },
  {
    fixture: "speed-dial",
    text: "Download",
    role: "menuitem",
    open: press("button", "Open actions"),
    close: pressEscape,
  },
  {
    fixture: "command-palette",
    text: "Commands",
    role: "dialog",
    open: press("button", "Open commands"),
    close: pressEscape,
  },
  {
    fixture: "select",
    text: "Durian",
    role: "listbox",
    open: press("combobox", "Fruit"),
    close: pressEscape,
  },
  {
    fixture: "combobox",
    text: "Durian",
    role: "listbox",
    open: async (page) => {
      await page.getByRole("combobox", { name: "Fruit" }).focus();
      await page.keyboard.press("ArrowDown");
    },
    close: pressEscape,
  },
  // What a press expands and collapses.
  {
    fixture: "accordion",
    text: "Ships in two days.",
    role: "region",
    open: press("button", "Shipping"),
    close: press("button", "Shipping"),
  },
  {
    fixture: "ai-reasoning",
    text: "Considering the options.",
    open: press("button", /^Thinking/),
    close: press("button", /^Thinking/),
  },
  {
    fixture: "ai-tool-call",
    text: "21°C",
    open: press("button", "Get weather"),
    close: press("button", "Get weather"),
  },
  {
    fixture: "sidebar",
    text: "Monthly",
    role: "group",
    open: press("button", "Reports"),
    close: press("button", "Reports"),
  },
  {
    fixture: "tree-view",
    text: "Invoices",
    open: async (page) => {
      await page.getByRole("treeitem", { name: "Documents" }).focus();
      await page.keyboard.press("ArrowRight");
    },
    close: (page) => page.keyboard.press("ArrowLeft"),
  },
  {
    fixture: "tabs",
    text: "Password panel",
    open: press("tab", "Password"),
    close: press("tab", "Profile"),
  },
];

/** Every element Tab reaches from the top of the page to its end: each drawn, none inert. */
async function tabStops(page: Page) {
  // Tab goes on from the element focus is on: from one put first on the page, out of the order.
  await page.evaluate(() => {
    const start = document.createElement("span");
    start.tabIndex = -1;
    start.dataset.tabStart = "";
    document.body.prepend(start);
    start.focus();
  });
  const stops: string[] = [];
  for (let step = 0; step < 40; step++) {
    await page.keyboard.press("Tab");
    const stop = await page.evaluate(() => {
      const at = document.activeElement;
      if (at === null || at === document.body || at.hasAttribute("data-tab-start"))
        return undefined;
      const { width, height } = at.getBoundingClientRect();
      const drawn = at.checkVisibility({ visibilityProperty: true }) && width > 0 && height > 0;
      // Numbers left out: a time that runs on (a reasoning's seconds) is the same stop.
      const text = (at.textContent ?? "").trim().replace(/\d+/g, "#").slice(0, 30);
      const label = `${at.localName}${at.id ? `#${at.id}` : ""} "${text}"`;
      return { label, drawn, inert: at.closest("[inert], [aria-hidden='true']") !== null };
    });
    // Past the last stop focus leaves the page (or, in some engines, comes round to the first).
    if (stop === undefined || stops.includes(stop.label)) break;
    expect(stop.drawn, `Tab reached ${stop.label}, which is not drawn`).toBe(true);
    expect(stop.inert, `Tab reached ${stop.label}, inside an inert or aria-hidden part`).toBe(
      false,
    );
    stops.push(stop.label);
  }
  // Focus back where it was at first, on nothing: a click does not focus a button in WebKit, and
  // a key pressed next would go to the last stop.
  await page.evaluate(() => {
    const start = document.querySelector<HTMLElement>("[data-tab-start]");
    start?.focus();
    start?.remove();
  });
  return stops;
}

async function expectClosed(page: Page, each: Closable, when: string, timeout?: number) {
  await expect(
    textOf(page, each.text).filter({ visible: true }),
    `${when}: "${each.text}" is drawn`,
  ).toHaveCount(0, { timeout });
  if (each.role)
    await expect(
      page.getByRole(each.role),
      `${when}: a ${each.role} in the accessibility tree`,
    ).toHaveCount(0, { timeout });
  // Read once, after the waits above: what is not drawn has left the tree with it. A snapshot
  // of the page is slow in WebKit, so it is given more time than an assertion.
  const tree = await page.locator("body").ariaSnapshot({ timeout: 15_000 });
  expect(tree.includes(each.text), `${when}: "${each.text}" in the accessibility tree`).toBe(false);
}

for (const runtime of RUNTIMES)
  for (const each of CLOSABLE)
    test(`${runtime} ${each.fixture}: closed, its content is not drawn, not in the accessibility tree, and Tab passes it`, async ({
      page,
    }) => {
      await page.goto(`/${runtime}.html?fixture=${each.fixture}`);
      await page.locator("button, [role='treeitem'], [role='combobox']").first().waitFor();
      await expectClosed(page, each, "at first");
      const before = await tabStops(page);
      await each.open(page);
      // Text that is a name only (an icon button's) is not drawn: there its role is.
      const shown = each.role ? page.getByRole(each.role) : textOf(page, each.text);
      await expect(shown.first(), "opened, it is drawn").toBeVisible();
      // Opened all the way before it closes: a press while it still moves has waited out
      // Playwright's action timeout in WebKit.
      await page.evaluate(() =>
        Promise.all(
          document
            .getAnimations()
            // What never ends (a spinner, a shimmer) is left running.
            .filter((animation) => animation.effect?.getComputedTiming().iterations !== Infinity)
            .map((animation) => animation.finished),
        ).then(() => undefined),
      );
      await each.close(page);
      // Closing renders after the key or the click, and a fade out, where there is one, ends
      // first: the first check waits for it. WebKit has been seen to take more than five seconds
      // to end a fade out while other pages ran.
      await expectClosed(page, each, "closed again", 15_000);
      expect(await tabStops(page), "Tab reaches what it reached before it opened").toEqual(before);
    });
