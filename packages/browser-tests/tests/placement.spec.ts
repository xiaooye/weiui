/*
 * Where an anchored overlay ends up when its side has no room, measured in the browser: a tooltip
 * whose trigger sits at the top edge of the viewport opens below it instead of over it, so it
 * neither covers the trigger nor takes its click (WCAG 1.4.13: the content must not hide what it
 * describes). And it says which side it is on (`data-side`), with its arrow on the edge that faces
 * the trigger, also when the browser flipped it. An engine with CSS anchor positioning places it
 * itself (every engine here has it now), one without has Core measure (`packages/core/src/layer.ts`;
 * tried by making `CSS.supports` say no, and on the fallback path); every runtime's tooltip is tried
 * on each.
 *
 * And where a switch's track labels are drawn: the word for its state on its track, set as the
 * stylesheet sets it (upper case), the other one not shown — whichever runtime wrote the markup.
 *
 * And that what is closed (an overlay, a collapsed panel, a tab panel not shown) is not drawn,
 * not in the accessibility tree, and not reached by Tab, whichever runtime keeps it on the page.
 */
import { expect, type Page, test } from "@playwright/test";

const RUNTIMES = ["react", "vue", "svelte", "elements"] as const;
const safariFocus = (engine: string) => engine === "webkit" && process.platform !== "linux";

type Box = { left: number; top: number; right: number; bottom: number };

/** Opens the tooltip fixture with its trigger `top` pixels from the viewport's top edge. */
async function open(page: Page, runtime: string, top: number, query = "") {
  await page.goto(`/${runtime}.html?fixture=tooltip${query}`);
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

  /*
   * Placed against its trigger, not merely on the right side of it: at its gap from the trigger's
   * edge, centred on it, inside the viewport — on each path Core has. The engine's own (CSS anchor
   * positioning where the engine has it: every engine these tests run has it now); measured, as in
   * an engine without anchor positioning (`CSS.supports` made to say no to it, so Core measures
   * and still uses the top layer); and the fallback path (`?overlay=fallback`: no top layer, no
   * anchor positioning, measured). Never the style sheet's no-runtime rule
   * (`:not([data-wui-position])`), which places it from whatever ancestor is positioned.
   */
  for (const path of ["engine", "no anchor positioning", "fallback"] as const)
    test(`${runtime} tooltip: placed against its trigger (${path})`, async ({ page }) => {
      if (path === "no anchor positioning")
        await page.addInitScript(() => {
          const supports = CSS.supports.bind(CSS) as (property: string, value?: string) => boolean;
          CSS.supports = ((property: string, value?: string) =>
            /anchor|position-area|position-try/.test(property)
              ? false
              : value === undefined
                ? supports(property)
                : supports(property, value)) as typeof CSS.supports;
        });
      for (const top of [200, 0]) {
        const query = path === "fallback" ? "&overlay=fallback" : "";
        const { trigger, content, side, tooltip } = await open(page, runtime, top, query);
        const anchored = await page.evaluate(
          () =>
            CSS.supports("anchor-name", "--wui") &&
            CSS.supports("position-area", "block-end") &&
            CSS.supports("position-try-fallbacks", "flip-block"),
        );
        const position = await tooltip.getAttribute("data-wui-position");
        expect(position, "how it is placed").toBe(
          path === "engine" && anchored ? "anchor" : "measured",
        );
        expect(side, `the side it is on (trigger at ${top})`).toBe(top === 0 ? "bottom" : "top");
        const gap = side === "top" ? trigger.top - content.bottom : content.top - trigger.bottom;
        expect(gap, `its gap from the trigger (trigger at ${top})`).toBeGreaterThanOrEqual(0);
        expect(gap, `its gap from the trigger (trigger at ${top})`).toBeLessThanOrEqual(12);
        const middle = (box: Box) => (box.left + box.right) / 2;
        expect(
          Math.abs(middle(content) - middle(trigger)),
          `centred on the trigger (trigger at ${top})`,
        ).toBeLessThan(1);
        const viewport = page.viewportSize() ?? { width: 0, height: 0 };
        expect(content.left, "inside the viewport, left").toBeGreaterThanOrEqual(0);
        expect(content.top, "inside the viewport, top").toBeGreaterThanOrEqual(0);
        expect(content.right, "inside the viewport, right").toBeLessThanOrEqual(viewport.width);
        expect(content.bottom, "inside the viewport, bottom").toBeLessThanOrEqual(viewport.height);
      }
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
      // Playwright's action timeout in WebKit. One that is cancelled moves no more either.
      await page.evaluate(() =>
        Promise.allSettled(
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

/*
 * Stack and StackItem lay out as CSS flexbox does, whichever runtime wrote them: each prop is
 * measured by where it puts the boxes (`stack-layout`; `@weiui/css`'s `utilities/layout.css`). The
 * test sizes the items itself, so that each distance is known: a gap is its spacing token's value
 * (a step with a decimal point too, `--wui-spacing-0\.5`), and in a right-to-left page `row` and
 * `start` follow the page, as CSS has them.
 */
type Edges = { left: number; right: number; top: number; bottom: number };
/** The box of each item by its text, and (`^`) of the stack around it. */
type Boxes = (key: string) => Edges;

/** Sizes the stack-layout fixture's items in `dir`, then the box of each item and (`^`) its stack. */
async function stackBoxes(page: Page, runtime: string, dir: "ltr" | "rtl"): Promise<Boxes> {
  await page.goto(`/${runtime}.html?fixture=stack-layout`);
  await page.getByText("K2", { exact: true }).waitFor();
  const boxes = await page.evaluate((direction) => {
    document.documentElement.dir = direction;
    const holder = (text: string) => {
      for (const element of Array.from(document.querySelectorAll<HTMLElement>("body *")))
        for (const node of Array.from(element.childNodes))
          if (node.nodeType === Node.TEXT_NODE && node.textContent?.trim() === text) return element;
      throw new Error(`no text "${text}"`);
    };
    const size = (text: string, inline?: number, block?: number, stack?: [number?, number?]) => {
      const item = holder(text);
      if (inline !== undefined) item.style.inlineSize = `${inline}px`;
      if (block !== undefined) item.style.blockSize = `${block}px`;
      const [stackInline, stackBlock] = stack ?? [];
      const around = item.parentElement as HTMLElement;
      if (stackInline !== undefined) around.style.inlineSize = `${stackInline}px`;
      if (stackBlock !== undefined) around.style.blockSize = `${stackBlock}px`;
    };
    for (const text of ["J1", "J2", "J3"]) size(text, 40, 20, [300]);
    for (const text of ["R1", "R2"]) size(text, 40, 20, [300]);
    for (const text of ["W1", "W2", "W3"]) size(text, 50, 20, [120]);
    for (const text of ["H1", "H2", "V1", "V2"]) size(text, 40, 20);
    size("C1", 40, 60);
    size("C2", 40, 20);
    size("C3", 40, 20);
    for (const text of ["A1", "A2"]) size(text, 50, 20, [60, 200]);
    size("G1", undefined, undefined, [300]);
    size("K1", undefined, undefined, [120]);
    const boxes: Record<string, { left: number; right: number; top: number; bottom: number }> = {};
    const read = (element: Element) => {
      const { left, right, top, bottom } = element.getBoundingClientRect();
      return { left, right, top, bottom };
    };
    const labels = ["J1", "J3", "R1", "R2", "W1", "W2", "W3", "H1", "H2", "V1", "V2"];
    for (const text of [...labels, "C2", "C3", "A1", "A2", "G1", "B1", "K1", "K2", "I1"]) {
      const item = holder(text);
      boxes[text] = read(item);
      boxes[`^${text}`] = read(item.parentElement as Element);
    }
    const paragraph = (holder("I1").parentElement as Element).parentElement as Element;
    boxes.paragraph = read(paragraph);
    return boxes;
  }, dir);
  return (key) => {
    const found = boxes[key];
    if (found === undefined) throw new Error(`no box ${key}`);
    return found;
  };
}

const near = (actual: number, expected: number, what: string) =>
  expect(actual, what).toBeCloseTo(expected, 0);

for (const runtime of RUNTIMES) {
  test(`${runtime} stack: each prop lays its items out as its CSS property does`, async ({
    page,
  }) => {
    const box = await stackBoxes(page, runtime, "ltr");
    const width = (key: string) => box(key).right - box(key).left;
    // justifyContent="space-between": the first item at the start edge, the last at the end.
    near(box("J1").left, box("^J1").left, "space-between: J1 at the start");
    near(box("J3").right, box("^J3").right, "space-between: J3 at the end");
    // direction="row-reverse": the first item at the end of the row, the second before it.
    near(box("R1").right, box("^R1").right, "row-reverse: R1 at the end");
    expect(box("R2").right, "row-reverse: R2 before R1").toBeLessThanOrEqual(box("R1").left);
    // wrap="wrap", gap=4 (16px), rowGap=1 (4px): two items fit a line, the third wraps.
    near(box("W2").left - box("W1").right, 16, "gap 4: 16px between W1 and W2");
    near(box("W3").left, box("^W3").left, "wrap: W3 starts the next line");
    near(box("W3").top - box("W1").bottom, 4, "rowGap 1: 4px between the lines, over gap");
    // A step with a decimal point is its token's value: gap=0.5 is 2px, columnGap=1.5 is 6px.
    near(box("H2").left - box("H1").right, 2, "gap 0.5: 2px");
    near(box("V2").left - box("V1").right, 6, "columnGap 1.5: 6px");
    // alignItems="center" centers C2 on the line C1 makes 60px tall; alignSelf="end" moves C3.
    near(
      (box("C2").top + box("C2").bottom) / 2,
      (box("^C2").top + box("^C2").bottom) / 2,
      "center",
    );
    near(box("C3").bottom, box("^C3").bottom, "alignSelf end, over alignItems center");
    // alignContent="end": the two lines (one item each) packed at the bottom of 200px.
    near(box("A2").bottom, box("^A2").bottom, "alignContent end: the last line at the end");
    near(box("A1").bottom, box("A2").top, "alignContent end: the lines packed together");
    // grow=1 takes what basis=24 (96px) leaves.
    near(width("B1"), 96, "basis 24: 96px");
    near(box("G1").left, box("^G1").left, "grow: G1 from the start");
    near(box("G1").right, box("B1").left, "grow: G1 up to B1");
    near(box("B1").right, box("^B1").right, "grow: B1 at the end");
    // shrink=0 keeps K1's basis while the 120px stack is too narrow; K2 shrinks.
    near(width("K1"), 96, "shrink 0: K1 keeps 96px");
    expect(width("K2"), "K2 shrinks").toBeLessThan(96);
    // inline: an inline-flex box on the paragraph's line, after its text.
    expect(box("^I1").left, "inline: after the text before it").toBeGreaterThan(
      box("paragraph").left,
    );
    expect(box("^I1").top, "inline: on the paragraph's line").toBeLessThan(box("paragraph").bottom);
    expect(width("^I1"), "inline: as wide as its content").toBeLessThan(width("paragraph") / 2);
  });

  test(`${runtime} stack: right to left, row and start follow the page`, async ({ page }) => {
    const box = await stackBoxes(page, runtime, "rtl");
    // The start edge is the right one: space-between's first item there, row-reverse's at the left.
    near(box("J1").right, box("^J1").right, "rtl space-between: J1 at the right");
    near(box("J3").left, box("^J3").left, "rtl space-between: J3 at the left");
    near(box("R1").left, box("^R1").left, "rtl row-reverse: R1 at the left");
    near(box("W1").left - box("W2").right, 16, "rtl gap 4: 16px between W2 and W1");
  });
}

/*
 * Grid and GridItem lay out as CSS Grid Layout does, whichever runtime wrote them: each prop is
 * measured by where it puts the boxes (`grid-layout`; `@weiui/css`'s `utilities/layout.css` and
 * the inline style each runtime writes from Core). The test sizes the grids, and where it matters
 * the items, itself, so that each track is known: `columns={3}` in 300px is three 100px columns
 * even with 250px of content no line break can split in one of them (put in by the test, so that
 * the fixture itself does not spill under the audit's text spacing), a gap is its spacing token's value, and in a right-to-left page
 * the columns and `start` / `end` follow the page.
 */
/** Sizes the grid-layout fixture's grids in `dir`, then the box of each item and (`^`) its grid. */
async function gridBoxes(page: Page, runtime: string, dir: "ltr" | "rtl"): Promise<Boxes> {
  await page.goto(`/${runtime}.html?fixture=grid-layout`);
  await page.getByText("N2", { exact: true }).waitFor();
  const boxes = await page.evaluate((direction) => {
    document.documentElement.dir = direction;
    const holder = (text: string) => {
      for (const element of Array.from(document.querySelectorAll<HTMLElement>("body *")))
        for (const node of Array.from(element.childNodes))
          if (node.nodeType === Node.TEXT_NODE && node.textContent?.trim() === text) return element;
      throw new Error(`no text "${text}"`);
    };
    const sizeGrid = (text: string, inline?: number, block?: number) => {
      const grid = holder(text).parentElement as HTMLElement;
      if (inline !== undefined) grid.style.inlineSize = `${inline}px`;
      if (block !== undefined) grid.style.blockSize = `${block}px`;
    };
    const sizeItem = (text: string, inline: number, block: number) => {
      const item = holder(text);
      item.style.inlineSize = `${inline}px`;
      item.style.blockSize = `${block}px`;
    };
    sizeGrid("E1", 300);
    // Content 250px wide that no line break can split, in the middle column.
    const wide = document.createElement("span");
    wide.style.display = "inline-block";
    wide.style.inlineSize = "250px";
    holder("E2").append(wide);
    sizeGrid("F1", undefined, 200);
    sizeGrid("T1", 400);
    for (const text of ["O1", "O2", "O3"]) sizeItem(text, 40, 20);
    sizeGrid("P1", 300);
    sizeGrid("C1", 200);
    for (const text of ["C1", "C2"]) sizeItem(text, 40, 20);
    sizeGrid("D1", 300, 100);
    sizeGrid("S1", 300);
    sizeGrid("N1", 200);
    const read = (element: Element) => {
      const { left, right, top, bottom } = element.getBoundingClientRect();
      return { left, right, top, bottom };
    };
    const boxes: Record<string, { left: number; right: number; top: number; bottom: number }> = {};
    const labels = ["E1", "E2", "E3", "F1", "F2", "T1", "T2", "O1", "O2", "O3", "P1", "P2"];
    const more = ["P3", "Q1", "Q2", "U1", "U2", "C1", "C2", "D1", "D2", "S1", "S2", "S3"];
    for (const text of [...labels, ...more, "L1", "M1", "N1", "N2", "I1"]) {
      const item = holder(text);
      boxes[text] = read(item);
      boxes[`^${text}`] = read(item.parentElement as Element);
    }
    boxes.paragraph = read((holder("I1").parentElement as Element).parentElement as Element);
    return boxes;
  }, dir);
  return (key) => {
    const found = boxes[key];
    if (found === undefined) throw new Error(`no box ${key}`);
    return found;
  };
}

for (const runtime of RUNTIMES) {
  test(`${runtime} grid: each prop places its items as its CSS property does`, async ({ page }) => {
    const box = await gridBoxes(page, runtime, "ltr");
    const width = (key: string) => box(key).right - box(key).left;
    const height = (key: string) => box(key).bottom - box(key).top;
    // columns=3 in 300px: three 100px columns, E2's 250px of content overflowing its own.
    near(width("E1"), 100, "columns 3: E1 100px");
    near(width("E2"), 100, "columns 3: the long content does not widen its column");
    near(box("E3").left, box("E2").right, "columns 3: E3 after it");
    near(box("E3").right, box("^E3").right, "columns 3: E3 at the end");
    // rows=2 in 200px: two 100px rows.
    near(height("F1"), 100, "rows 2: F1 100px");
    near(box("F2").top, box("F1").bottom, "rows 2: F2 under F1");
    // templateColumns="1fr 3fr" in 400px, over columns=2: 100px and 300px.
    near(width("T1"), 100, "templateColumns: T1 100px, over columns");
    near(width("T2"), 300, "templateColumns: T2 300px");
    // autoFlow="column" with rows=2: O2 under O1, O3 starts the next column.
    near(box("O2").left, box("O1").left, "autoFlow column: O2 in O1's column");
    near(box("O2").top, box("O1").bottom, "autoFlow column: O2 under O1");
    near(box("O3").top, box("O1").top, "autoFlow column: O3 in O1's row");
    expect(box("O3").left, "autoFlow column: O3 in the next column").toBeGreaterThanOrEqual(
      box("O1").right,
    );
    // gap=4 (16px), rowGap=1 (4px); a step with a decimal point is its token's value.
    near(box("P2").left - box("P1").right, 16, "gap 4: 16px between the columns");
    near(box("P3").top - box("P1").bottom, 4, "rowGap 1: 4px between the rows, over gap");
    near(box("Q2").left - box("Q1").right, 2, "gap 0.5: 2px");
    near(box("U2").left - box("U1").right, 6, "columnGap 1.5: 6px");
    // justifyItems="center", alignItems="end" in 100px columns of 60px rows (autoRows="60px");
    // C2's justifySelf / alignSelf "start" over them.
    near((box("C1").left + box("C1").right) / 2, box("^C1").left + 50, "justifyItems center");
    near(box("C1").bottom, box("^C1").top + 60, "alignItems end, in a 60px row (autoRows)");
    near(box("C2").left, box("^C2").left + 100, "justifySelf start, over justifyItems");
    near(box("C2").top, box("^C2").top, "alignSelf start, over alignItems");
    // justifyContent="end", alignContent="center": two 50px columns at the end of 300px, the
    // 20px row in the middle of 100px.
    near(box("D2").right, box("^D2").right, "justifyContent end: D2 at the end");
    near(box("D1").left, box("^D1").right - 100, "justifyContent end: D1 before it");
    near(box("D1").top, box("^D1").top + 40, "alignContent center");
    // columnSpan=2, rowSpan=2 (30px rows), column="1 / -1", and column="2" over columnSpan=2.
    near(width("S1"), 200, "columnSpan 2: two columns");
    near(box("S2").left, box("^S2").left + 200, "columnSpan 2: S2 in the third column");
    near(height("S3"), 60, "rowSpan 2: two 30px rows");
    near(width("L1"), 300, 'column "1 / -1": every column');
    near(width("M1"), 100, 'column "2" over columnSpan: one column');
    near(box("M1").left, box("^M1").left + 100, 'column "2": the second column');
    // templateAreas: N2 fills "head" (the first row, both columns), N1 "main" (second row, right).
    near(width("N2"), 200, "area head: both columns");
    near(box("N2").top, box("^N2").top, "area head: the first row");
    near(box("N1").left, box("^N1").left + 100, "area main: the second column");
    near(box("N1").top, box("N2").bottom, "area main: the second row");
    // inline: an inline-grid box on the paragraph's line, after its text.
    expect(box("^I1").left, "inline: after the text before it").toBeGreaterThan(
      box("paragraph").left,
    );
    expect(box("^I1").top, "inline: on the paragraph's line").toBeLessThan(box("paragraph").bottom);
    expect(width("^I1"), "inline: as wide as its content").toBeLessThan(width("paragraph") / 2);
  });

  test(`${runtime} grid: right to left, the columns and start follow the page`, async ({
    page,
  }) => {
    const box = await gridBoxes(page, runtime, "rtl");
    near(box("E1").right, box("^E1").right, "rtl columns: E1 at the right");
    near(box("P1").left - box("P2").right, 16, "rtl gap 4: 16px between P2 and P1");
    near(box("D2").left, box("^D2").left, "rtl justifyContent end: D2 at the left");
    near(box("C2").right, box("^C2").left + 100, "rtl justifySelf start: the right of its column");
    near(box("N1").left, box("^N1").left, "rtl area main: the left column");
  });
}

/*
 * A page that gives its overlays a container (a preview frame), on the fallback path
 * (`?overlay=fallback`): the open dialog is moved into the container its `to` selects. Elements
 * moves nothing — each part is rendered where it is written — so there it stays in its group.
 */
for (const runtime of RUNTIMES)
  test(`${runtime} dialog-in-container: off the top layer the dialog is in its container`, async ({
    page,
  }) => {
    await page.goto(`/${runtime}.html?fixture=dialog-in-container&overlay=fallback`);
    const dialog = page.getByRole("dialog", { name: "Edit profile" });
    await dialog.waitFor();
    await page.evaluate(
      () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))),
    );
    const where = await page.evaluate(() => {
      const content = document.querySelector('[role="dialog"]') as Element;
      return {
        layer: content.getAttribute("data-wui-layer"),
        inContainer: document.getElementById("preview")?.contains(content) ?? false,
        inPage: document.getElementById("page")?.contains(content) ?? false,
        drawn: content.getBoundingClientRect().height > 0,
      };
    });
    expect(where.layer, "on the fallback path").toBe("fallback");
    expect(where.drawn, "the dialog is drawn").toBe(true);
    if (runtime === "elements") expect(where.inPage, "where it is written").toBe(true);
    else expect(where.inContainer, "in the container `to` selects").toBe(true);
  });

/** Ctrl+K, as the page (Windows, Linux) reads it, on the document the palette listens to. */
async function openPaletteByShortcut(page: Page): Promise<void> {
  // ⌘K where the page takes the platform for Apple's (WebKit's user agent may say so).
  await page.evaluate(async () => {
    const press = (init: KeyboardEventInit) =>
      document.dispatchEvent(new KeyboardEvent("keydown", { key: "k", bubbles: true, ...init }));
    press({ ctrlKey: true });
    await new Promise((done) => requestAnimationFrame(done));
    if (document.querySelector('[role="dialog"]') === null) press({ metaKey: true });
  });
}

/**
 * Every exit on the page done (what never ends, a spinner, left running), a frame asked for until
 * then. WebKit runs a composited exit — a drawer's slide out — without frames of the page's own,
 * and while other pages kept the machine busy (2026-12-19) it stopped asking for them: the
 * document timeline stood five seconds behind the clock, the slide part way through, the closed
 * drawer still drawn and in the accessibility tree, until something asked for a frame. Playwright's
 * polling asks for none. Closed it was all along: Core's `data-state`, as the press landed.
 */
async function exitsDone(page: Page): Promise<void> {
  await page.evaluate(async () => {
    const ending = () =>
      document
        .getAnimations()
        .filter(
          (animation) =>
            animation.playState === "running" &&
            animation.effect?.getComputedTiming().iterations !== Infinity,
        );
    while (ending().length > 0) await new Promise((done) => requestAnimationFrame(done));
  });
}

/*
 * A drawer, a dialog and a command palette that are not modal (`modal` false), in the top layer and on the
 * fallback path: open, the page behind still scrolls (no `overflow: hidden` on the body), is not
 * inert (nothing `:modal`), and a real click on its button lands there — no backdrop takes it —
 * and closes the overlay as a press outside. The page is scrolled down to that button, the
 * overlay's trigger (where focus was as it opened) out of view above: focus stays where the press
 * put it — on the button, where the browser focuses a pressed button (WebKit does not) — and is not
 * taken back to the trigger, which would scroll the page under the pointer before the release.
 */
for (const runtime of RUNTIMES)
  for (const path of ["top layer", "fallback"] as const)
    for (const overlay of ["drawer", "dialog", "palette"] as const)
      test(`${runtime} overlays-not-modal: a ${overlay} not modal leaves the page usable, a press outside focus where it put it (${path})`, async ({
        page,
        browserName,
      }) => {
        const query = path === "fallback" ? "&overlay=fallback" : "";
        await page.goto(`/${runtime}.html?fixture=overlays-not-modal${query}`);
        const behind = page.getByRole("button", { name: "Behind" });
        await behind.waitFor();
        // The button far down the page, out of the flow: the trigger stays at the top.
        await behind.evaluate((button) => {
          document.body.style.minBlockSize = "300vh";
          button.style.position = "absolute";
          button.style.insetBlockStart = "200vh";
          button.style.insetInlineStart = "8px";
        });
        const trigger = page.getByRole("button", {
          name: overlay === "dialog" ? "Profile" : "Filters",
        });
        if (overlay !== "palette") await trigger.click();
        else {
          // Focus on the drawer's trigger as the palette opens: where it would go back to.
          await trigger.focus();
          await openPaletteByShortcut(page);
        }
        const name = { drawer: "Filters", dialog: "Profile", palette: "Commands" }[overlay];
        await page.getByRole("dialog", { name }).waitFor();
        const open = await behind.evaluate((button) => {
          // The button near the bottom of the view, clear of the overlay; the trigger above it.
          window.scrollTo(
            0,
            button.getBoundingClientRect().top + window.scrollY - innerHeight + 80,
          );
          return {
            overflow: getComputedStyle(document.body).overflow,
            scrolled: window.scrollY,
            modal: document.querySelector(":modal") !== null,
            inert: document.querySelector('[role="status"]')?.closest("[inert]") !== null,
          };
        });
        expect(open.overflow, "the body is not locked").not.toBe("hidden");
        expect(open.scrolled, "the page scrolls").toBeGreaterThan(0);
        expect(open.modal, "nothing is modal").toBe(false);
        expect(open.inert, "the page behind is not inert").toBe(false);
        const id = await page.getByRole("dialog", { name }).getAttribute("id");
        expect(id, "the dialog's id").toBeTruthy();
        await behind.click();
        await expect(page.getByRole("status")).toHaveText("Behind pressed: 1");
        // Closed as the press lands (Core's `data-state`), then gone once its exit is done.
        await expect(page.locator(`[id="${id}"][data-state="open"]`), "closed").toHaveCount(0);
        await exitsDone(page);
        await expect(page.getByRole("dialog", { name })).toHaveCount(0);
        const after = await page.evaluate(() => ({
          scrolled: window.scrollY,
          focused: document.activeElement?.textContent?.trim() ?? null,
          onPage: document.activeElement === document.body,
        }));
        expect(after.scrolled, "the page is where it was scrolled to").toBe(open.scrolled);
        if (safariFocus(browserName))
          expect(after.onPage, "WebKit focuses no pressed button: focus is on the page").toBe(true);
        else expect(after.focused, "focus on the button pressed").toBe("Behind");
      });

/*
 * A side drawer (the default placement) on a narrow view leaves a strip of the page beside it a
 * finger can press: the backdrop to dismiss a modal drawer, the page itself beside one that is not
 * modal. At 320 and 412 px wide the gap between the drawer's box and the view, in the inline
 * direction, is at least 44 px (the rule keeps 56).
 */
for (const runtime of RUNTIMES)
  for (const path of ["top layer", "fallback"] as const)
    for (const width of [320, 412] as const)
      test(`${runtime} overlays-not-modal: a side drawer leaves a 44px strip of the page at ${width}px (${path})`, async ({
        page,
      }) => {
        const query = path === "fallback" ? "&overlay=fallback" : "";
        await page.setViewportSize({ width, height: width === 320 ? 640 : 839 });
        await page.goto(`/${runtime}.html?fixture=overlays-not-modal${query}`);
        await page.getByRole("button", { name: "Filters" }).click();
        const drawer = page.getByRole("dialog", { name: "Filters" });
        await drawer.waitFor();
        // Let the slide-in finish: the box is measured at rest.
        await page.evaluate(
          () =>
            new Promise((done) =>
              requestAnimationFrame(() =>
                Promise.all(document.getAnimations().map((a) => a.finished)).then(done, done),
              ),
            ),
        );
        const box = await drawer.evaluate((element) => {
          const { left, right } = element.getBoundingClientRect();
          return { left, right, view: document.documentElement.clientWidth };
        });
        const gap = box.view - (box.right - box.left);
        // Whichever edge it sits on, the strip on the other side is the whole gap.
        expect(
          gap,
          `the view ${box.view}px, the drawer ${box.right - box.left}px wide`,
        ).toBeGreaterThanOrEqual(44);
      });

/*
 * A command palette, modal, whose `onInteractOutside` keeps it open while "Keep open" is checked:
 * a real press on its backdrop — the overlay on the fallback path, `::backdrop` in the top layer —
 * asks it once and closes the palette; with "Keep open" checked, it is asked again and the palette
 * stays open, the click that follows the press on the overlay included.
 */
for (const runtime of RUNTIMES)
  for (const path of ["top layer", "fallback"] as const)
    test(`${runtime} overlays-interact-outside: a modal palette's backdrop asks onInteractOutside (${path})`, async ({
      page,
    }) => {
      const query = path === "fallback" ? "&overlay=fallback" : "";
      await page.goto(`/${runtime}.html?fixture=overlays-interact-outside${query}`);
      const status = page.getByRole("status");
      await expect(status).toHaveText("Outside presses: 0");
      const palette = page.getByRole("dialog", { name: "Commands" });
      const pressBackdrop = async () => {
        await openPaletteByShortcut(page);
        await palette.waitFor();
        expect(await palette.getAttribute("aria-modal"), "the palette is modal").toBe("true");
        // The view's top-left corner: the backdrop, away from the palette.
        await page.mouse.click(4, 4);
      };
      await pressBackdrop();
      await expect(status).toHaveText("Outside presses: 1");
      await expect(palette).toHaveCount(0);
      await page.getByRole("checkbox", { name: "Keep open" }).check();
      await pressBackdrop();
      await expect(status).toHaveText("Outside presses: 2");
      // The click after the press: nothing more to close it.
      await page.evaluate(
        () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))),
      );
      await expect(palette).toBeVisible();
    });

/**
 * The page's scroll position once it has stopped moving: polled each frame until it has stayed
 * the same for 20 frames, so that a smooth scroll the page started has run to its end.
 */
async function settledScroll(page: Page): Promise<number> {
  return page.evaluate(
    () =>
      new Promise<number>((done) => {
        let last = window.scrollY;
        let still = 0;
        let frames = 0;
        const tick = () => {
          frames += 1;
          if (window.scrollY === last) still += 1;
          else {
            still = 0;
            last = window.scrollY;
          }
          if (still >= 20 || frames > 600) done(window.scrollY);
          else requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      }),
  );
}

/**
 * The popover fixture on a tall page that scrolls smoothly (`scroll-behavior: smooth` on the root,
 * as many sites set it), the trigger a screen down; the page scrolled so that the trigger is
 * `where` the view's top edge (its top quarter cut off, or just past it), and the popover opened
 * from it by keyboard, without the page moving. Focus is in the popover, on its field.
 */
async function openPopoverScrolled(
  page: Page,
  runtime: string,
  where: "partly in view" | "just out of view",
) {
  await page.goto(`/${runtime}.html?fixture=popover`);
  const trigger = page.getByRole("button", { name: "Settings" });
  await trigger.waitFor();
  await page.addStyleTag({
    content: "html { scroll-behavior: smooth } body { min-block-size: 400vh }",
  });
  await trigger.evaluate((element, at) => {
    const spacer = document.createElement("div");
    spacer.style.blockSize = "100vh";
    document.body.prepend(spacer);
    const box = element.getBoundingClientRect();
    const top =
      at === "partly in view"
        ? box.top + window.scrollY + box.height / 4
        : box.bottom + window.scrollY + 4;
    window.scrollTo({ top, behavior: "instant" });
    (element as HTMLElement).focus({ preventScroll: true });
    // The `scroll` event of that scroll comes with the next frame: past, before the popover opens
    // and would close on it.
    return new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
  }, where);
  await settledScroll(page);
  await page.keyboard.press("Enter");
  const popover = page.getByRole("dialog", { name: "Display settings" });
  await expect(popover).toBeVisible();
  await expect(page.getByRole("textbox", { name: "Width" })).toBeFocused();
  return { trigger, popover };
}

/*
 * A popover closes as something it is not in scrolls (`scrollOutside`: its anchor's place goes
 * stale). The user scrolled: focus, which was in the popover, goes back to its trigger — and the
 * page stays where the user scrolled it. Focus given back with the browser's scroll into view
 * would pull it back against that scroll (WebKit does, smoothly, to a trigger cut off at the top or
 * just above the view; Core's `returnFocus` gives focus back with `preventScroll` after a scroll or
 * a pointer). A real wheel, over the page and not the popover.
 */
for (const runtime of RUNTIMES)
  for (const where of ["partly in view", "just out of view"] as const)
    test(`${runtime} popover-scroll-close: a wheel that closes a popover is not pulled back as focus returns (trigger ${where})`, async ({
      page,
    }) => {
      const { trigger, popover } = await openPopoverScrolled(page, runtime, where);
      const before = await settledScroll(page);
      const view = page.viewportSize() ?? { width: 800, height: 600 };
      await page.mouse.move(4, view.height - 4);
      // WebKit now and then lets a wheel go by without scrolling: one more, only while the page
      // has not moved — a second wheel after the first one scrolled would hide a pull back.
      await expect(async () => {
        if ((await page.evaluate(() => window.scrollY)) === before) await page.mouse.wheel(0, 10);
        await expect(popover).toHaveCount(0, { timeout: 1_000 });
      }).toPass({ timeout: 10_000 });
      const after = await settledScroll(page);
      expect(after, `scrolled to ${before} before the wheel`).toBeGreaterThanOrEqual(before);
      await expect(trigger, "focus, lost with the popover, back on the trigger").toBeFocused();
    });

/*
 * The other way: Escape closes the popover with its trigger out of view above. A keyboard user
 * has to see where focus went: focus goes back to the trigger, and the browser scrolls it into
 * view.
 */
for (const runtime of RUNTIMES)
  test(`${runtime} popover-scroll-close: Escape gives focus back to a trigger out of view and scrolls it into view`, async ({
    page,
  }) => {
    const { trigger, popover } = await openPopoverScrolled(page, runtime, "just out of view");
    await expect(trigger).not.toBeInViewport();
    await page.keyboard.press("Escape");
    await expect(popover).toHaveCount(0);
    await expect(trigger).toBeFocused();
    await expect(trigger).toBeInViewport();
  });

/**
 * `fixture` on a tall page that scrolls smoothly, its trigger `name` a screen down; the page
 * scrolled until the trigger is just out of view above, focus on it without the page moving, and
 * the overlay opened from it with Enter (by keyboard: the page does not move to a pointer). Returns
 * the trigger and where the page rests.
 */
async function openFromTriggerOutOfView(
  page: Page,
  runtime: string,
  fixture: string,
  name: string,
) {
  await page.goto(`/${runtime}.html?fixture=${fixture}`);
  const trigger = page.getByRole("button", { name, exact: true });
  await trigger.waitFor();
  await page.addStyleTag({
    content: "html { scroll-behavior: smooth } body { min-block-size: 400vh }",
  });
  await trigger.evaluate((element) => {
    const spacer = document.createElement("div");
    spacer.style.blockSize = "100vh";
    document.body.prepend(spacer);
    const box = element.getBoundingClientRect();
    window.scrollTo({ top: box.bottom + window.scrollY + 4, behavior: "instant" });
    (element as HTMLElement).focus({ preventScroll: true });
    return new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
  });
  await settledScroll(page);
  await expect(trigger).not.toBeInViewport();
  await page.keyboard.press("Enter");
  return { trigger, scrolled: await settledScroll(page) };
}

/*
 * Focus given back as a menu or a dialog closes, after what closed it (Core's `returnFocus`, the
 * same for every runtime): the trigger out of view above. A press outside a menu (not modal) leaves
 * focus where the press put it — the page — and the page where it was: focus taken back to the
 * trigger would scroll the page under the pointer. Escape gives focus back to the trigger and the
 * browser scrolls it into view: a keyboard user has to see where focus went. A press on a modal
 * dialog's backdrop gives focus back to its trigger without scrolling the page.
 */
for (const runtime of RUNTIMES) {
  test(`${runtime} overlay-close-focus: a press outside a menu leaves focus and the page where the press put them`, async ({
    page,
  }) => {
    const { trigger, scrolled } = await openFromTriggerOutOfView(page, runtime, "menu", "Actions");
    const menu = page.getByRole("menu", { name: "Actions" });
    await expect(menu).toBeVisible();
    const view = page.viewportSize() ?? { width: 800, height: 600 };
    // The bottom corner of the view: the page itself, away from the menu and every control.
    await page.mouse.click(4, view.height - 4);
    await expect(menu).toHaveCount(0);
    expect(await settledScroll(page), "the page where it was").toBe(scrolled);
    await expect(trigger, "focus not taken back to the trigger").not.toBeFocused();
  });

  test(`${runtime} overlay-close-focus: Escape closes a menu and gives focus back to its trigger, scrolled into view`, async ({
    page,
  }) => {
    const { trigger } = await openFromTriggerOutOfView(page, runtime, "menu", "Actions");
    const menu = page.getByRole("menu", { name: "Actions" });
    await expect(menu).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(menu).toHaveCount(0);
    await expect(trigger).toBeFocused();
    await expect(trigger).toBeInViewport();
  });

  test(`${runtime} overlay-close-focus: a press on a modal dialog's backdrop gives focus back to its trigger without scrolling the page`, async ({
    page,
  }) => {
    const { trigger, scrolled } = await openFromTriggerOutOfView(
      page,
      runtime,
      "dialog",
      "Edit profile",
    );
    const dialog = page.getByRole("dialog", { name: "Edit profile" });
    await expect(dialog).toBeVisible();
    expect(await dialog.getAttribute("aria-modal"), "the dialog is modal").toBe("true");
    // The view's top-left corner: the backdrop, away from the dialog.
    await page.mouse.click(4, 4);
    await expect(dialog).toHaveCount(0);
    await expect(trigger, "focus back on the trigger").toBeFocused();
    expect(await settledScroll(page), "the page where it was").toBe(scrolled);
    await expect(trigger).not.toBeInViewport();
  });
}

/** An overlay opened from a trigger a pointer presses, and the ways a pointer closes it. */
interface Triggered {
  fixture: string;
  trigger: (page: Page) => ReturnType<Page["getByRole"]>;
  /** The open content, by its role and name. */
  content: (page: Page) => ReturnType<Page["getByRole"]>;
  /** A part in it whose press closes it: an item, its close button, a day. */
  item: (page: Page) => ReturnType<Page["getByRole"]>;
}

const TRIGGERED: readonly Triggered[] = [
  {
    fixture: "dialog",
    trigger: (page) => page.getByRole("button", { name: "Edit profile" }),
    content: (page) => page.getByRole("dialog", { name: "Edit profile" }),
    item: (page) => page.getByRole("button", { name: "Cancel" }),
  },
  {
    fixture: "drawer",
    trigger: (page) => page.getByRole("button", { name: "Filters" }),
    content: (page) => page.getByRole("dialog", { name: "Filters" }),
    item: (page) => page.getByRole("button", { name: "Close", exact: true }),
  },
  {
    fixture: "popover",
    trigger: (page) => page.getByRole("button", { name: "Settings" }),
    content: (page) => page.getByRole("dialog", { name: "Display settings" }),
    item: (page) => page.getByRole("button", { name: "Done" }),
  },
  {
    fixture: "menu",
    trigger: (page) => page.getByRole("button", { name: "Actions" }),
    content: (page) => page.getByRole("menu", { name: "Actions" }),
    item: (page) => page.getByRole("menuitem", { name: "Copy" }),
  },
  {
    fixture: "select",
    trigger: (page) => page.getByRole("combobox", { name: "Fruit" }),
    content: (page) => page.getByRole("listbox"),
    item: (page) => page.getByRole("option", { name: "Apple" }),
  },
  {
    fixture: "date-picker",
    trigger: (page) => page.getByRole("button", { name: /^Due date\b/ }),
    content: (page) => page.getByRole("dialog", { name: "Choose date" }),
    item: (page) => page.getByRole("button", { name: "Thursday, March 20, 2025" }),
  },
  {
    fixture: "command-palette",
    trigger: (page) => page.getByRole("button", { name: "Open commands" }),
    content: (page) => page.getByRole("dialog", { name: "Commands" }),
    item: (page) => page.getByRole("option", { name: "New file" }),
  },
  {
    fixture: "speed-dial",
    trigger: (page) => page.getByRole("button", { name: "Open actions" }),
    content: (page) => page.getByRole("menuitem", { name: "Share" }),
    item: (page) => page.getByRole("menuitem", { name: "Share" }),
  },
];

/**
 * Where focus is, said against the trigger the test marked: `trigger`, `body`, or the element. Read
 * after a frame, asked for: a runtime that renders the close in a frame waits for one, and WebKit,
 * busy, has given none until asked (`exitsDone`); Playwright's polling asks for none.
 */
const focusIs = (page: Page) =>
  page.evaluate(async () => {
    await new Promise((done) => requestAnimationFrame(done));
    const at = document.activeElement;
    if (at === null || at === document.body) return "body";
    if (at.hasAttribute("data-trigger")) return "trigger";
    return `${at.localName} "${(at.textContent ?? "").trim().slice(0, 20)}"`;
  });

/*
 * Focus given back to the trigger a pointer pressed (WAI-ARIA APG: a popup that closes returns
 * focus to the control that opened it). WebKit gives no focus to a button a pointer presses (Safari
 * on macOS does the same): as the overlay opens, focus is on the page, and Core's `focusOrigin`
 * falls back to the trigger that names the content, or the button pressed (a command palette's
 * owner's button names none). Closed with Escape or by a press on an item or a close button, focus
 * is on the trigger in every engine. Whether the trigger then shows a focus ring is the browser's
 * own call (`:focus-visible`), noted with each test, not asserted: see Core's `focusOrigin`.
 */
for (const runtime of RUNTIMES)
  for (const each of TRIGGERED)
    for (const close of ["Escape", "a press in it"] as const)
      test(`${runtime} overlay-trigger-focus: a ${each.fixture} a pointer opened, closed by ${close}, gives focus back to its trigger`, async ({
        page,
      }) => {
        await page.goto(`/${runtime}.html?fixture=${each.fixture}`);
        const trigger = each.trigger(page);
        await trigger.waitFor();
        await trigger.evaluate((element) => {
          element.setAttribute("data-trigger", "");
          const focused: string[] = [];
          (window as unknown as { focusedAtPress: string[] }).focusedAtPress = focused;
          document.addEventListener(
            "focusin",
            (event) => {
              const at = event.target as Element;
              focused.push(at === element ? "trigger" : at.localName);
            },
            true,
          );
        });
        await trigger.click();
        await expect(each.content(page).first()).toBeVisible();
        await exitsDone(page);
        const atOpen = await page.evaluate(
          () => (window as unknown as { focusedAtPress: string[] }).focusedAtPress,
        );
        test.info().annotations.push({ type: "focus on opening", description: atOpen.join(" > ") });
        if (close === "Escape") await page.keyboard.press("Escape");
        else await each.item(page).click();
        // Its exit run to the end: WebKit, busy, has held one back for seconds (`exitsDone`).
        await exitsDone(page);
        await expect.poll(() => focusIs(page), "focus back on the trigger").toBe("trigger");
        const visible = await trigger.evaluate((element) => element.matches(":focus-visible"));
        test.info().annotations.push({ type: ":focus-visible", description: String(visible) });
        console.log(
          `[probe] ${runtime} ${each.fixture} ${close}: opening ${atOpen.join(">")} :focus-visible ${visible}`,
        );
      });

/*
 * The same, with the trigger inside an element that takes focus (`tabindex="-1"`, as a page's
 * `<main>` often has): WebKit gives a button a pointer presses no focus, but the nearest ancestor
 * that takes it — that element — so as the overlay opens, focus is on it, not on the page. Chromium
 * and Firefox focus the trigger. Each engine's start is asserted first; focus goes back to the
 * trigger in both, not to the element around it (Core's `focusOrigin`, rows 2a and 2b).
 */
for (const runtime of RUNTIMES)
  for (const each of TRIGGERED)
    for (const close of ["Escape", "a press in it"] as const)
      test(`${runtime} overlay-trigger-focus: a ${each.fixture} a pointer opened, its trigger in an element that takes focus, closed by ${close}, gives focus back to its trigger`, async ({
        page,
        browserName,
      }) => {
        await page.goto(`/${runtime}.html?fixture=${each.fixture}`);
        const trigger = each.trigger(page);
        await trigger.waitFor();
        await trigger.evaluate((element) => {
          element.setAttribute("data-trigger", "");
          // The outermost element around the trigger, below the body: where the fixture is.
          let around: Element = element;
          while (around.parentElement !== null && around.parentElement !== document.body)
            around = around.parentElement;
          around.setAttribute("tabindex", "-1");
          around.setAttribute("data-around", "");
          const focused: string[] = [];
          (window as unknown as { focusedAtPress: string[] }).focusedAtPress = focused;
          document.addEventListener(
            "focusin",
            (event) => {
              const at = event.target as Element;
              focused.push(at === element ? "trigger" : at === around ? "around" : at.localName);
            },
            true,
          );
        });
        await trigger.click();
        await expect(each.content(page).first()).toBeVisible();
        await exitsDone(page);
        const atOpen = await page.evaluate(
          () => (window as unknown as { focusedAtPress: string[] }).focusedAtPress,
        );
        expect(atOpen[0], "what the press focused").toBe(
          safariFocus(browserName) ? "around" : "trigger",
        );
        if (close === "Escape") await page.keyboard.press("Escape");
        else await each.item(page).click();
        await exitsDone(page);
        await expect.poll(() => focusIs(page), "focus back on the trigger").toBe("trigger");
      });

/** An overlay with an exit, the text only its content shows, and how it opens. */
const EXITING = [
  { fixture: "drawer", text: "Search", open: press("button", "Filters"), role: "dialog" },
  {
    fixture: "dialog",
    text: "Change your name, then save.",
    open: press("button", "Edit profile"),
    role: "dialog",
  },
  { fixture: "popover", text: "Width", open: press("button", "Settings"), role: "dialog" },
  { fixture: "menu", text: "Duplicate", open: press("button", "Actions"), role: "menu" },
  {
    fixture: "command-palette",
    text: "New file",
    open: press("button", "Open commands"),
    role: "dialog",
  },
] as const;

/*
 * An overlay closed is closed at once for everyone, while it may still be seen going: its exit (a
 * fade, a slide, with `display` and `overlay` held by `allow-discrete`) is frozen the moment it
 * starts — every animation on the page held at `playbackRate` 0, as WebKit has held one for seconds
 * on a busy machine — and then, in that frame, nothing in its content takes focus, a press in its
 * box lands on the page behind, and it is not in the accessibility tree: inert (HTML: an inert node
 * is hidden from assistive technology), and so in Chromium's own tree, read through its DevTools
 * protocol. Playwright's `ariaSnapshot` and `getByRole` do not read `inert` (1.59: its injected
 * role code has no word of it), so a snapshot is no witness here: the content's `inert` is.
 */
for (const runtime of RUNTIMES)
  for (const each of EXITING)
    test(`${runtime} overlay-exit-inert: a ${each.fixture} closed is out of reach while its exit runs`, async ({
      page,
      browserName,
    }) => {
      await page.goto(`/${runtime}.html?fixture=${each.fixture}`);
      await page.locator("button").first().waitFor();
      await each.open(page);
      const content = page.getByRole(each.role).first();
      await expect(content).toBeVisible();
      await exitsDone(page);
      // Marked, and every exit frozen as it starts.
      await content.evaluate((element) => {
        element.setAttribute("data-exiting", "");
        const freeze = () => {
          for (const animation of document.getAnimations()) animation.playbackRate = 0;
        };
        document.addEventListener("transitionrun", freeze, true);
        document.addEventListener("animationstart", freeze, true);
      });
      const box = await content.boundingBox();
      await page.keyboard.press("Escape");
      await expect(page.locator(`[data-exiting][data-state="open"]`), "closed").toHaveCount(0);
      const seen = await page.evaluate((box) => {
        const element = document.querySelector<HTMLElement>("[data-exiting]");
        if (element === null) return { onPage: false, drawn: false, focusable: false, hit: false };
        const drawn = element.checkVisibility();
        // Anything in it a script can focus: its fields, buttons, items, and itself.
        const parts = [
          element,
          ...element.querySelectorAll<HTMLElement>("input, button, [tabindex], [role]"),
        ];
        const focusable = parts.some((part) => {
          part.focus();
          return element.contains(document.activeElement);
        });
        const at = box
          ? document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2)
          : null;
        return { onPage: true, drawn, focusable, hit: at !== null && element.contains(at) };
      }, box);
      const snapshot = (await page.locator("body").ariaSnapshot({ timeout: 15_000 })).includes(
        each.text,
      );
      const inert = await page.evaluate(
        () => document.querySelector("[data-exiting]")?.closest("[inert]") != null,
      );
      // Chromium's own accessibility tree: a node, not ignored, that reads the text.
      let chromium: boolean | undefined;
      if (browserName === "chromium") {
        const cdp = await page.context().newCDPSession(page);
        const { nodes } = (await cdp.send("Accessibility.getFullAXTree")) as {
          nodes: { ignored: boolean; name?: { value?: unknown } }[];
        };
        chromium = nodes.some(
          (node) => !node.ignored && String(node.name?.value ?? "").includes(each.text),
        );
        await cdp.detach();
      }
      console.log(
        `[exit] ${runtime} ${each.fixture}: on page ${seen.onPage}, drawn ${seen.drawn}, focusable ${seen.focusable}, hit ${seen.hit}, inert ${inert}, in snapshot ${snapshot}, in Chromium's tree ${chromium}`,
      );
      expect(seen.focusable, "a part of it takes focus").toBe(false);
      expect(seen.hit, "a press in its box lands in it").toBe(false);
      if (chromium !== undefined)
        expect(chromium, `"${each.text}" in Chromium's accessibility tree`).toBe(false);
      // On the page and drawn, it is inert; not drawn, the snapshot sees what is there.
      if (seen.drawn) expect(inert, "drawn as it goes, it is inert").toBe(true);
      else expect(snapshot, `"${each.text}" in the accessibility tree`).toBe(false);
    });

/*
 * A card made a link (`card-link`: React's and Vue's `asChild`, Svelte's `child` snippet, the
 * card's classes on a link in Elements) looks pressable because it is one: Tab reaches it as a
 * link named by its text, it draws the focus ring round itself, and a pointer over it lifts it (a
 * deeper shadow; the move only where motion is welcome). A card that is not a link stays as it is.
 */
for (const runtime of RUNTIMES)
  test(`${runtime} card-link: focus ring, hover lift, reduced motion`, async ({
    page,
    browserName,
  }) => {
    await page.goto(`/${runtime}.html?fixture=card-link`);
    const link = page.getByRole("link", { name: "Account Profile, password, and sessions" });
    await link.waitFor();
    const look = () =>
      link.evaluate((element) => {
        const style = getComputedStyle(element);
        return {
          outline: `${style.outlineStyle} ${style.outlineWidth}`,
          shadow: style.boxShadow,
          translate: style.translate,
          transition: style.transitionDuration,
          decoration: style.textDecorationLine,
        };
      });
    const rest = await look();
    expect(rest.decoration, "a card link's text is not underlined").toBe("none");
    // WebKit's Tab passes over links (Safari's setting, off by default; known/failures.ts): there
    // the link is focused as a script would, which shows the ring too.
    if (safariFocus(browserName)) await link.focus();
    else await page.keyboard.press("Tab");
    await expect(link, "Tab reaches the card").toBeFocused();
    expect((await look()).outline, "its focus ring").toBe("solid 3px");
    await link.evaluate((element) => (element as HTMLElement).blur());
    await link.hover();
    await page.waitForTimeout(400);
    const hovered = await look();
    expect(hovered.shadow, "hovered, it lifts: a deeper shadow").not.toBe(rest.shadow);
    expect(hovered.translate, "and moves up").not.toBe("none");
    await page.mouse.move(0, 0);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await link.hover();
    const still = await look();
    expect(still.translate, "with reduced motion it does not move").toBe("none");
    expect(
      still.transition.split(",").every((duration) => Number.parseFloat(duration) === 0),
      `nor animate (${still.transition})`,
    ).toBe(true);
  });
