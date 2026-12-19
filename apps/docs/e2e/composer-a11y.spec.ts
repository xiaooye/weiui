import AxeBuilder from "@axe-core/playwright";
import type { Locator, Page } from "@playwright/test";
import {
  childrenOf,
  type Design,
  expect,
  type Scene,
  SHORT,
  shareHash,
  test,
  VIEWPORT,
} from "./support/composer-scene";

test.use({ viewport: VIEWPORT });

/**
 * The Composer and the playground, scanned with axe in each state a user meets, in both languages
 * and both colour schemes: WCAG 2.2 AA, as the site's own audit (`a11y/audit.spec.ts`). The design
 * on the canvas is scanned too: a template that fails is the template's or the component's fault.
 */

const TAGS = ["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"];
type Locale = "en" | "zh";

/** What each state is reached by, in each language. */
const WORDS = {
  en: {
    composer: "/composer",
    playground: "/playground?component=Button",
    preview: "Preview",
    code: "Code",
    json: "JSON",
    theme: "Theme…",
    apply: "Apply JSON",
    welcome: "Welcome back.",
    refused: "The document was refused; the canvas is unchanged.",
    sync: "Sync to a folder…",
  },
  zh: {
    composer: "/zh/composer",
    playground: "/zh/playground?component=Button",
    preview: "预览",
    code: "代码",
    json: "JSON",
    theme: "主题…",
    apply: "应用 JSON",
    welcome: "欢迎回来。",
    refused: "文档被拒绝，画布未改动。",
    sync: "同步到文件夹…",
  },
} as const;
type Words = (typeof WORDS)[Locale];

/** The Sign in template in `locale`, as the engine builds it, as JSON (as a share link carries it). */
async function signIn(locale: Locale): Promise<Design> {
  // The engine is an ES module only, which a spec cannot `require`: imported where it is used.
  const { templateDocument } = await import("@weiui/composer-engine");
  const json: Design = JSON.parse(JSON.stringify(templateDocument("login", locale)));
  return json;
}

/** How many paragraphs `crowded` adds: more than any panel shows without scrolling. */
const MANY = 60;
/**
 * The Sign in template with `MANY` more paragraphs under its root: the layer tree, the panel it is
 * in and the canvas scroll, which they do not with a template's few nodes.
 */
async function crowded(locale: Locale): Promise<Design> {
  const doc = await signIn(locale);
  const lines = Array.from({ length: MANY }, (_, index) => ({
    id: `line-${index + 1}`,
    component: "Text",
    children: `${index + 1}`,
  }));
  return {
    ...doc,
    nodes: [
      ...doc.nodes.map((node) =>
        node.id === doc.root
          ? { ...node, children: [...childrenOf(doc, doc.root), ...lines.map((line) => line.id)] }
          : node,
      ),
      ...lines,
    ],
  };
}

/**
 * `crowded` open from a share link. Not `scene.open`, which frames the whole stage in the viewport:
 * the stage of a design this long is taller than the viewport, and scrolls in the canvas.
 */
async function openCrowded(scene: Scene, words: Words, locale: Locale) {
  await scene.page.goto(`${words.composer}${shareHash(await crowded(locale))}`);
  await expect(scene.stage).toBeVisible({ timeout: 30000 });
  await expect(scene.saveState).toBeVisible({ timeout: 30000 });
  await expect(scene.layer(`line-${MANY}`)).toHaveCount(1, SHORT);
}

/** The Sign in template open, its email input selected: outline, handles, panel, layout bar. */
async function selected(scene: Scene, words: Words, locale: Locale) {
  await scene.open(await signIn(locale), words.composer);
  await scene.select("email");
  await expect(scene.handle("end")).toBeVisible(SHORT);
  await expect(scene.layoutBar).toBeVisible(SHORT);
  await expect(scene.page.locator(".wc-inspector")).toBeVisible(SHORT);
}
async function mode(scene: Scene, name: string) {
  const button = scene.bar.getByRole("button", { name, exact: true });
  await button.click(SHORT);
  await expect(button).toHaveAttribute("aria-pressed", "true", SHORT);
}

/**
 * A design with accessibility problems Core finds (a button with no name, an input with no label),
 * its input selected: the marks on the layers and the canvas, the problem in the panel.
 */
async function flawed(scene: Scene, words: Words, locale: Locale) {
  const doc: Design = {
    version: "1.1",
    locale,
    root: "root",
    nodes: [
      { id: "root", component: "Stack", props: { gap: 4 }, children: ["close", "email"] },
      {
        id: "close",
        component: "Button",
        props: { iconOnly: true, variant: "ghost" },
        layout: { align: "start" },
      },
      { id: "email", component: "Input", props: { placeholder: "Email" } },
    ],
  };
  await scene.open(doc, words.composer);
  await expect(scene.diagnostics).toHaveAttribute("data-count", "2", SHORT);
  await scene.select("email");
  await expect(scene.page.locator(".wc-node-diagnostics")).toBeVisible(SHORT);
}

interface State {
  name: string;
  reach(scene: Scene, words: Words, locale: Locale): Promise<void>;
  /** What the state is about: still on screen when the page is scanned. */
  shows(scene: Scene): Locator;
  /** The state shows a preview frame, which the scan must have gone into. */
  frame?: boolean;
  /**
   * The regions that scroll in this state, and only with more than fits: checked to scroll before
   * the scan, so that the scan sees each of them scrolling (`scrollable-region-focusable`).
   */
  scrolls?(scene: Scene): readonly Locator[];
}
const STATES: readonly State[] = [
  { name: "a node selected", reach: selected, shows: (scene) => scene.handle("end") },
  {
    name: "the layout bar's alignment panel open",
    shows: (scene) => scene.page.locator(".wc-align-pop"),
    reach: async (scene, words, locale) => {
      const { catalog } = await import("@weiui/composer-engine");
      const doc = await signIn(locale);
      const container = doc.nodes.find((node) => {
        const entry: { flow?: unknown } | undefined = Reflect.get(catalog, node.component);
        return entry?.flow !== undefined;
      });
      if (!container) throw new Error("The Sign in template has no container");
      await scene.open(doc, words.composer);
      await scene.select(container.id);
      // Opened at the page's top, where it is scanned: a scroll of the page closes a popover.
      await scene.page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
      await expect.poll(() => scene.page.evaluate(() => window.scrollY), SHORT).toBe(0);
      await scene.page.locator("#wc-bar-align").click(SHORT);
      await expect(scene.page.locator(".wc-align-pop")).toBeVisible(SHORT);
    },
  },
  {
    name: "a design with accessibility problems",
    reach: flawed,
    shows: (scene) => scene.page.locator(".wc-node-diagnostics"),
  },
  {
    name: "the accessibility problems listed",
    shows: (scene) => scene.diagnosticsList,
    reach: async (scene, words, locale) => {
      await flawed(scene, words, locale);
      // Opened at the page's top, where it is scanned: a scroll of the page closes a popover.
      await scene.page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
      await expect.poll(() => scene.page.evaluate(() => window.scrollY), SHORT).toBe(0);
      await scene.diagnostics.click(SHORT);
      await expect(scene.diagnosticsList).toBeVisible(SHORT);
    },
  },
  {
    name: "the design menu open",
    shows: (scene) => scene.page.getByRole("menu"),
    reach: async (scene, words, locale) => {
      await selected(scene, words, locale);
      await scene.page.locator('.wc-docbar button[aria-haspopup="menu"]').click(SHORT);
      await expect(scene.page.getByRole("menu")).toBeVisible(SHORT);
    },
  },
  {
    name: "the design menu with folder sync offered",
    shows: (scene) => scene.page.locator(".wc-menu-hint"),
    reach: async (scene, words, locale) => {
      await scene.memoryFolderPicker();
      await selected(scene, words, locale);
      await scene.page.locator('.wc-docbar button[aria-haspopup="menu"]').click(SHORT);
      await expect(scene.page.getByRole("menuitem", { name: words.sync })).toBeVisible(SHORT);
    },
  },
  {
    name: "syncing to a folder",
    shows: (scene) => scene.page.locator(".wc-docbar .wc-sync-stop"),
    reach: async (scene, words, locale) => {
      await scene.memoryFolderPicker();
      await selected(scene, words, locale);
      await scene.menu(words.sync);
      await expect(scene.page.locator(".wc-docbar .wc-sync-line")).toBeVisible(SHORT);
    },
  },
  {
    name: "the theme panel open",
    shows: (scene) => scene.page.locator(".wc-theme"),
    reach: async (scene, words, locale) => {
      await selected(scene, words, locale);
      await scene.menu(words.theme);
      await expect(scene.page.locator(".wc-theme")).toBeVisible(SHORT);
    },
  },
  {
    name: "the preview",
    shows: (scene) => scene.page.locator("iframe.wc-preview"),
    frame: true,
    reach: async (scene, words, locale) => {
      await selected(scene, words, locale);
      await mode(scene, words.preview);
      const frame = scene.page.frameLocator("iframe.wc-preview");
      await expect(frame.getByText(words.welcome)).toBeVisible({ timeout: 15000 });
    },
  },
  {
    name: "the code",
    shows: (scene) => scene.code,
    scrolls: (scene) => [scene.code],
    reach: async (scene, words, locale) => {
      await selected(scene, words, locale);
      await mode(scene, words.code);
      await expect(scene.code).toBeVisible(SHORT);
    },
  },
  {
    name: "a refused document in the JSON view",
    shows: (scene) => scene.page.locator("#wc-refused"),
    reach: async (scene, words, locale) => {
      await selected(scene, words, locale);
      await mode(scene, words.json);
      const json = scene.page.locator("#wc-json");
      const doc = JSON.parse(await json.inputValue(SHORT)) as Design;
      await json.fill(
        JSON.stringify({
          ...doc,
          nodes: [...doc.nodes, { id: "x", component: "NoSuchComponent" }],
        }),
      );
      await scene.page.getByRole("button", { name: words.apply, exact: true }).click(SHORT);
      await expect(scene.page.locator("#wc-refused")).toContainText(words.refused, SHORT);
    },
  },
  {
    name: "a refused field",
    shows: (scene) => scene.page.locator("#wc-field-href-error"),
    reach: async (scene, words, locale) => {
      await scene.open(await signIn(locale), words.composer);
      const link = (await signIn(locale)).nodes.find((node) => node.component === "Link");
      if (!link) throw new Error("The Sign in template has no link");
      await scene.select(link.id);
      const href = scene.page.locator("#wc-field-href");
      await href.fill("javascript:alert(1)");
      await href.press("Enter");
      await expect(scene.page.locator("#wc-field-href-error")).toBeVisible(SHORT);
    },
  },
  {
    name: "a design of many nodes",
    shows: (scene) => scene.page.locator(".wc-inspector"),
    scrolls: (scene) => [
      scene.page.locator(".wc-panel.wc-end"),
      scene.page.locator(".wc-board"),
      scene.page.locator(".wc-panel.wc-start"),
    ],
    reach: async (scene, words, locale) => {
      await openCrowded(scene, words, locale);
      await scene.layer("email").click(SHORT);
      const chosen = scene.page.locator('[aria-selected="true"] > [data-layer="email"]');
      await expect(chosen).toHaveCount(1, SHORT);
      await expect(scene.page.locator(".wc-inspector")).toBeVisible(SHORT);
    },
  },
  {
    name: "the changes of a load that removed many nodes",
    shows: (scene) => scene.page.locator(".wc-changes"),
    scrolls: (scene) => [scene.page.locator(".wc-changes")],
    reach: async (scene, words, locale) => {
      await openCrowded(scene, words, locale);
      await mode(scene, words.json);
      // Back to the template: every paragraph is removed, which the changes list, none a button.
      await scene.page.locator("#wc-json").fill(JSON.stringify(await signIn(locale)));
      await scene.page.getByRole("button", { name: words.apply, exact: true }).click(SHORT);
      const changes = scene.page.locator(".wc-changes li");
      await expect.poll(() => changes.count(), SHORT).toBeGreaterThanOrEqual(MANY);
    },
  },
  {
    name: "the playground",
    shows: (scene) => scene.page.locator(".wc-inspector"),
    reach: async (scene, words) => {
      await scene.start(words.playground);
      await expect(scene.page.locator(".wc-inspector")).toBeVisible(SHORT);
    },
  },
];

/**
 * Until every finite animation and transition on what is drawn has ended: colours are final. What
 * is not drawn is left out: Firefox does not run the transitions of the fields inside a closed
 * `details` (the layout's "More"), which stay at their start and never finish.
 */
const still = (page: Page) =>
  page.evaluate(() =>
    Promise.all(
      document
        .getAnimations()
        .filter((animation) => {
          const effect = animation.effect;
          const target = effect instanceof KeyframeEffect ? effect.target : null;
          return (
            effect?.getComputedTiming().endTime !== Infinity &&
            (!target || target.checkVisibility())
          );
        })
        .map((animation) => animation.finished.catch(() => undefined)),
    ).then(() => undefined),
  );

/**
 * Whether the design bar is wholly below the site's sticky header, so nothing of it is under the
 * header: what each of them is, and whether the bar's top is at or below the header's bottom.
 */
const clearOfHeader = (page: Page) =>
  page.evaluate(() => {
    const docbar = document.querySelector(".wc-docbar")?.getBoundingClientRect();
    const header = document.querySelector("header")?.getBoundingClientRect();
    return {
      docbar: docbar !== undefined,
      header: header !== undefined,
      clear: docbar !== undefined && header !== undefined && docbar.top >= header.bottom,
    };
  });

for (const state of STATES)
  for (const locale of ["en", "zh"] as const)
    for (const colorScheme of ["light", "dark"] as const)
      test(`${state.name} · ${locale} · ${colorScheme}`, async ({ scene, page }) => {
        await page.emulateMedia({ colorScheme });
        await state.reach(scene, WORDS[locale], locale);
        await still(page);
        // Scanned as the page opens, at its top: the scene scrolls the workbench to the top of the
        // viewport, which leaves what is above it (the design bar) part-way under the site's sticky
        // header, and axe then measures its buttons by the sliver left (target-size). Scrolled once
        // the page is still: WebKit scrolls a focused text field back into view while the layout
        // still changes (a refused field's message), which undid a scroll made before.
        await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
        await expect.poll(() => page.evaluate(() => window.scrollY), SHORT).toBe(0);
        await expect
          .poll(() => clearOfHeader(page), SHORT)
          .toEqual({ docbar: true, header: true, clear: true });
        await expect(state.shows(scene)).toBeVisible(SHORT);
        for (const region of state.scrolls?.(scene) ?? [])
          expect(
            await region.evaluate((element) => element.scrollHeight > element.clientHeight),
            "the region scrolls",
          ).toBe(true);
        const results = await new AxeBuilder({ page }).withTags(TAGS).analyze();
        if (state.frame)
          // A node in the frame is named by the frame's selector and its own.
          expect(
            [...results.passes, ...results.violations].some((rule) =>
              rule.nodes.some((node) => node.target.length > 1),
            ),
            "the scan went into the preview frame",
          ).toBe(true);
        const found = results.violations.map((rule) => ({
          rule: rule.id,
          impact: rule.impact,
          help: rule.help,
          nodes: rule.nodes.map((node) => ({
            target: node.target.join(" >>> "),
            summary: node.failureSummary,
            related: [...node.any, ...node.all, ...node.none].flatMap((check) =>
              (check.relatedNodes ?? []).map((related) => related.target.join(" >>> ")),
            ),
          })),
        }));
        if (found.length)
          console.log(`AXE ${JSON.stringify({ state: state.name, locale, colorScheme, found })}`);
        expect(found).toEqual([]);
      });
