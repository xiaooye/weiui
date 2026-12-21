import {
  type BrowserContext,
  test as base,
  expect,
  type FrameLocator,
  type Locator,
  type Page,
} from "@playwright/test";

/**
 * A scene for the Composer's canvas: it opens a given design and drives the canvas by node id —
 * where a node is, a drag from one point to another, the document as it stands now.
 *
 * - Nothing leaves the machine: every request to a host other than `localhost` or `127.0.0.1` is
 *   aborted before the first navigation (the docs site's dev mode loads an analytics script).
 * - A test fails on any `pageerror` it did not declare with `scene.allowError`.
 */

export type Point = { x: number; y: number };
export type Box = { x: number; y: number; width: number; height: number };

export interface DesignNode {
  id: string;
  component: string;
  props?: Record<string, unknown>;
  children?: string | readonly string[];
  layout?: Record<string, unknown>;
  slot?: string;
}
export interface Design {
  version: "1.1";
  locale: "en" | "zh";
  root: string;
  nodes: readonly DesignNode[];
}

/**
 * The viewport a Composer spec uses (`test.use({ viewport: VIEWPORT })`; a project's device would
 * otherwise set 1280 × 720): the palette, the layout bar and the whole canvas in view at once.
 */
export const VIEWPORT = { width: 1600, height: 1200 } as const;

/** A short wait for anything that is on screen or about to be. */
export const SHORT = { timeout: 5000 } as const;
const LOCAL = new Set(["localhost", "127.0.0.1"]);

/** The fragment a share link carries the design in, uncompressed (`share.ts`, `1.b.`). */
export function shareHash(design: Design): string {
  return `#design=1.b.${Buffer.from(JSON.stringify(design), "utf8").toString("base64url")}`;
}

/** The node `id` of `doc`; fails the test when it is missing. */
export function nodeOf(doc: Design, id: string): DesignNode {
  const node = doc.nodes.find((each) => each.id === id);
  if (!node) throw new Error(`No node "${id}" in the document`);
  return node;
}
/** The child ids of `id` (none when it holds text). */
export function childrenOf(doc: Design, id: string): readonly string[] {
  const children = nodeOf(doc, id).children;
  return Array.isArray(children) ? children : [];
}
/** The id of the node that holds `id`, or undefined for the root. */
export function parentOf(doc: Design, id: string): string | undefined {
  return doc.nodes.find((node) => Array.isArray(node.children) && node.children.includes(id))?.id;
}

export interface DragOptions {
  /** Pointer moves between the threshold and the target. */
  steps?: number;
  /** Runs with the pointer over the target and the button still down. */
  during?: () => Promise<void>;
  /** Held from just after the press until after the release. */
  hold?: "Alt" | "Shift";
  /** Whether the drop is meant to change the document (default true); false waits for the drag to end. */
  change?: boolean;
}

export class Scene {
  private allowed: RegExp[] = [];
  readonly errors: string[] = [];

  constructor(readonly page: Page) {
    page.on("pageerror", (error) => {
      if (!this.allowed.some((pattern) => pattern.test(error.message)))
        this.errors.push(error.message);
    });
  }

  /** A `pageerror` this test expects, so it does not fail the test. */
  allowError(pattern: RegExp) {
    this.allowed.push(pattern);
  }

  get stage(): Locator {
    return this.page.locator(".wc-stage");
  }
  get status(): Locator {
    return this.page.locator(".wc-status");
  }
  /** The bar above the workbench: modes, Undo, Redo. */
  get bar(): Locator {
    return this.page.locator(".wc-bar");
  }
  get layoutBar(): Locator {
    return this.page.locator(".wc-layoutbar");
  }
  /** The canvas element(s) drawn for node `id`. */
  node(id: string): Locator {
    return this.page.locator(`.wc-design [data-genui-node="${id}"]`);
  }
  /** The row of node `id` in the layer tree. */
  layer(id: string): Locator {
    return this.page.locator(`[data-layer="${id}"]`);
  }
  /** The selection outline the canvas draws around the selected node. */
  get selection(): Locator {
    return this.page.locator(".wc-selection:not([data-extra])");
  }
  /** A resize handle of the selected node (`end`, `bottom`, `bottom-end`, …). */
  handle(name: string): Locator {
    return this.page.locator(`.wc-handle-point[data-handle="${name}"]`);
  }
  /** The middle of a resize handle of the selected node. */
  async handleAt(name: string): Promise<Point> {
    const handle = this.handle(name);
    await expect(handle).toBeVisible(SHORT);
    return at((await handle.boundingBox(SHORT)) as Box, 0.5, 0.5);
  }

  /**
   * Opens `design` from a share link. The Composer opens a link as an unsaved copy: nothing is
   * written to storage, and editing, undo and the JSON view work as on a saved design.
   */
  async open(design: Design, path = "/composer") {
    // The layer rows of the server's HTML are the default design's: the link's are there once the
    // page is hydrated, which is part of loading it (`loaded`), not a short wait.
    await this.page.goto(`${path}${shareHash(design)}`);
    await this.loaded();
    await expect(this.layer(design.root)).toBeVisible(SHORT);
    for (const node of design.nodes) await expect(this.layer(node.id)).toHaveCount(1, SHORT);
    await this.frame();
  }

  /**
   * Opens `design` from a share link as `open` does, for a design taller than the canvas's view:
   * its stage is never whole in the viewport (the board clips it), so instead of waiting for that,
   * the page is scrolled once to put the workbench at the viewport's top.
   */
  async openTall(design: Design, path = "/composer") {
    await this.page.goto(`${path}${shareHash(design)}`);
    await expect(this.stage).toBeVisible({ timeout: 30000 });
    await expect(this.saveState).toBeVisible({ timeout: 30000 });
    await expect(this.layer(design.root)).toBeVisible(SHORT);
    for (const node of design.nodes) await expect(this.layer(node.id)).toHaveCount(1, SHORT);
    await this.chunksLoaded();
    await this.page.evaluate(() => {
      const workbench = document.querySelector(".wc-workbench");
      if (!workbench) throw new Error("No workbench on the page");
      window.scrollBy({ top: workbench.getBoundingClientRect().top - 8, behavior: "instant" });
    });
  }

  /**
   * Scrolls the page so the workbench starts at the top of the viewport: the palette, the layout
   * bar and the canvas in view, so nothing scrolls between measuring and pointing.
   */
  async frame() {
    // Scrolled as far as it goes; the page may end before the workbench reaches the top. An
    // instant scroll is done when `scrollBy` returns, so it is checked at once, not a poll later.
    const framed = () =>
      this.page.evaluate(() => {
        const workbench = document.querySelector(".wc-workbench");
        if (!workbench) return "no workbench";
        const place = () => {
          const top = workbench.getBoundingClientRect().top;
          const end = document.documentElement.scrollHeight - window.innerHeight;
          // Scrolling goes by whole pixels: within one of the mark is there.
          return { top, end, framed: top < 9.5 || window.scrollY >= end - 1 };
        };
        let { top, end, framed } = place();
        if (!framed) {
          window.scrollBy({ top: top - 8, behavior: "instant" });
          ({ top, end, framed } = place());
        }
        return framed ? "framed" : `top ${top}, scrolled ${window.scrollY} of ${end}`;
      });
    await expect.poll(framed, SHORT).toBe("framed");
    await expect(this.stage).toBeInViewport({ ratio: 1, ...SHORT });
  }

  /**
   * Where the canvas is on the page: the top edge of `.wc-board` in page pixels (its place in the
   * document, whatever the scroll), and how far the page is scrolled.
   */
  boardPlace(): Promise<{ top: number; scrollY: number }> {
    return this.page.evaluate(() => {
      const board = document.querySelector(".wc-board");
      if (!board) throw new Error("No .wc-board on the page");
      return { top: board.getBoundingClientRect().top + window.scrollY, scrollY: window.scrollY };
    });
  }
  /**
   * Records `boardPlace` at every frame from now on (until the page reloads), so that a jump that
   * comes and goes between two checks is seen too: read with `boardSpread`.
   */
  async watchBoard() {
    await this.page.evaluate(() => {
      const seen = { top: [] as number[], scrollY: [] as number[] };
      Reflect.set(window, "__board", seen);
      const tick = () => {
        if (Reflect.get(window, "__board") !== seen) return;
        const board = document.querySelector(".wc-board");
        if (board) {
          seen.top.push(board.getBoundingClientRect().top + window.scrollY);
          seen.scrollY.push(window.scrollY);
        }
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
  }
  /** How far the board's top and the page's scroll went apart over the frames `watchBoard` saw. */
  boardSpread(): Promise<{ top: number; scrollY: number; frames: number }> {
    return this.page.evaluate(() => {
      const seen = Reflect.get(window, "__board") as
        | { top: number[]; scrollY: number[] }
        | undefined;
      if (!seen) throw new Error("watchBoard was not called on this page");
      const spread = (values: number[]) =>
        values.length ? Math.max(...values) - Math.min(...values) : 0;
      return { top: spread(seen.top), scrollY: spread(seen.scrollY), frames: seen.top.length };
    });
  }

  /** The union of the boxes drawn for node `id`, in viewport pixels. */
  async box(id: string): Promise<Box> {
    await expect(this.node(id).first()).toBeAttached(SHORT);
    await this.settled();
    const box = await this.node(id).evaluateAll((elements) => {
      const rects = elements
        .map((element) => element.getBoundingClientRect())
        .filter((rect) => rect.width > 0 || rect.height > 0);
      if (!rects.length) return undefined;
      const left = Math.min(...rects.map((rect) => rect.left));
      const top = Math.min(...rects.map((rect) => rect.top));
      const right = Math.max(...rects.map((rect) => rect.right));
      const bottom = Math.max(...rects.map((rect) => rect.bottom));
      return { x: left, y: top, width: right - left, height: bottom - top };
    });
    if (!box) throw new Error(`Node "${id}" has no box on the canvas`);
    return box;
  }

  /**
   * Waits for the canvas's own motion to end: after a change the nodes that moved fly from where
   * they were (a transform), and the selection outline glides to its node; a box measured meanwhile
   * is somewhere in between. Endless animations are not waited. Text is measured in the site's
   * fonts, once they have loaded.
   */
  async settled() {
    await this.page.evaluate(() =>
      Promise.all<unknown>([
        // `ready` settles a frame late even with nothing to load: only awaited while loading.
        document.fonts.status === "loading" ? document.fonts.ready : undefined,
        ...(document.querySelector(".wc-surface")?.getAnimations({ subtree: true }) ?? [])
          .filter((animation) => animation.effect?.getComputedTiming().endTime !== Infinity)
          .map((animation) => animation.finished.catch(() => undefined)),
      ]).then(() => undefined),
    );
  }

  /** A point inside node `id`: `inline` and `block` from 0 (start, top) to 1 (end, bottom). */
  async point(id: string, { inline = 0.5, block = 0.5 } = {}): Promise<Point> {
    return at(await this.box(id), inline, block);
  }

  /** The middle of the palette entry for `component`, found with the palette's own search. */
  async entry(component: string): Promise<Point> {
    await this.page.locator("#wc-palette-search").fill(component, SHORT);
    const entry = this.page.locator(`.wc-entry[data-add="${component}"]`).first();
    await expect(entry).toBeVisible(SHORT);
    return at((await entry.boundingBox(SHORT)) as Box, 0.5, 0.5);
  }

  /** Something that changes whenever the document does: the drawn design and the layer tree. */
  fingerprint(): Promise<string> {
    return this.page.evaluate(
      () =>
        `${document.querySelector(".wc-design")?.innerHTML ?? ""}|${[
          ...document.querySelectorAll("[data-layer]"),
        ]
          .map((row) => row.getAttribute("data-layer"))
          .join(",")}`,
    );
  }
  /** Runs `act` and waits until the document has changed. */
  async changes(act: () => Promise<void>) {
    const before = await this.fingerprint();
    await act();
    await expect.poll(() => this.fingerprint(), SHORT).not.toBe(before);
  }

  private async inView(point: Point, what: string) {
    const size = this.page.viewportSize();
    if (!size) return;
    // Firefox reports a pointer outside the viewport at a wrong place with no button down.
    expect(
      point.x >= 0 && point.y >= 0 && point.x < size.width && point.y < size.height,
      `${what} (${Math.round(point.x)}, ${Math.round(point.y)}) is inside the ${size.width}×${size.height} viewport`,
    ).toBe(true);
  }

  /**
   * Presses at `from`, moves past the drag threshold, moves to `to` in steps and releases; then
   * waits for the document to change (or, with `change: false`, for the drag to end).
   */
  async drag(from: Point, to: Point, options: DragOptions = {}) {
    const { steps = 10, during, hold, change = true } = options;
    const nudge = { x: from.x + (to.x >= from.x ? 8 : -8), y: from.y + (to.y >= from.y ? 8 : -8) };
    await this.inView(from, "drag start");
    await this.inView(nudge, "drag threshold");
    await this.inView(to, "drag target");
    const before = change ? await this.fingerprint() : "";
    const mouse = this.page.mouse;
    await mouse.move(from.x, from.y);
    await mouse.down();
    if (hold) await this.page.keyboard.down(hold);
    await mouse.move(nudge.x, nudge.y, { steps: 2 });
    await mouse.move(to.x, to.y, { steps });
    if (during) await during();
    await mouse.up();
    if (hold) await this.page.keyboard.up(hold);
    await expect(this.page.locator(".wc-workbench[data-dragging]")).toHaveCount(0, SHORT);
    await expect(this.page.locator(".wc-surface[data-gesture]")).toHaveCount(0, SHORT);
    if (change) await expect.poll(() => this.fingerprint(), SHORT).not.toBe(before);
  }

  /** Switches the workbench's mode by its button. */
  async mode(name: "Design" | "Preview" | "Code" | "JSON") {
    await this.bar.getByRole("button", { name, exact: true }).click(SHORT);
  }

  /**
   * The document as it stands, read from the JSON view (`#wc-json`, the GenUI document the
   * Composer exports); then back to the design. The selection is kept, but the workbench is drawn
   * anew: focus is on the Design button afterwards, not where it was.
   */
  async read(): Promise<Design> {
    await this.mode("JSON");
    const text = await this.page.locator("#wc-json").inputValue(SHORT);
    await this.mode("Design");
    await expect(this.stage).toBeVisible(SHORT);
    const doc = JSON.parse(text) as Design;
    await expect(this.node(doc.root).first()).toBeAttached(SHORT);
    await this.frame();
    return doc;
  }

  /** Selects node `id` by its row in the layer tree. */
  async select(id: string) {
    await this.layer(id).click(SHORT);
    await expect(this.page.locator(`[data-layer-item="${id}"]`)).toHaveAttribute(
      "aria-selected",
      "true",
      SHORT,
    );
    await expect(this.selection).toHaveAttribute("data-selected", id, SHORT);
  }
  /** The ids selected in the layer tree, the primary one first is not guaranteed. */
  selected(): Promise<string[]> {
    return this.page
      .locator('[role="treeitem"][aria-selected="true"]')
      .evaluateAll((rows) => rows.map((row) => row.getAttribute("data-layer-item") ?? ""));
  }

  /**
   * The child ids of `id` as the layer tree shows them: the document's structure without leaving
   * the design (and so without moving focus). Only nodes whose rows are open are listed.
   */
  treeChildren(id: string): Promise<string[]> {
    return this.page
      .locator(`[data-layer-item="${id}"] > [role="group"] > [role="treeitem"]`)
      .evaluateAll((rows) => rows.map((row) => row.getAttribute("data-layer-item") ?? ""));
  }

  /** Presses Tab from `start` until `target` has focus: the way a keyboard reaches it. */
  async tabTo(start: Locator, target: Locator, limit = 40) {
    await start.focus(SHORT);
    for (let step = 0; step < limit; step++) {
      if (await target.evaluate((element) => element === document.activeElement)) return;
      await this.page.keyboard.press("Tab");
    }
    await expect(target).toBeFocused(SHORT);
  }

  /**
   * Presses `key` (Tab by default) from wherever focus is until `target` has it: the way a keyboard
   * gets there, nothing focused by script (`tabTo` focuses its start first).
   */
  async pressTo(target: Locator, key = "Tab", limit = 200) {
    const focused = () =>
      target.evaluateAll((elements) =>
        elements.some((element) => element === document.activeElement),
      );
    for (let step = 0; step < limit && !(await focused()); step++)
      await this.page.keyboard.press(key);
    expect(await focused(), `${key} × ${limit} reaches ${target}`).toBe(true);
  }

  /**
   * The name of what the keyboard is on: the option a focused combobox points at
   * (`aria-activedescendant`), else the focused element; its `aria-label`, else its text.
   */
  activeName(): Promise<string> {
    return this.page.evaluate(() => {
      const focused = document.activeElement;
      const pointed = focused?.getAttribute("aria-activedescendant");
      const active = (pointed && document.getElementById(pointed)) || focused;
      if (!active) return "";
      return (active.getAttribute("aria-label") ?? active.textContent ?? "")
        .replace(/\s+/g, " ")
        .trim();
    });
  }
  /** Presses `key` (↓ by default) until what the keyboard is on is named `name` (`activeName`). */
  async pressToName(name: string, key = "ArrowDown", limit = 80) {
    for (let step = 0; step < limit && (await this.activeName()) !== name; step++)
      await this.page.keyboard.press(key);
    expect(await this.activeName()).toBe(name);
  }

  /**
   * How the focused element shows its focus: "shown" when it matches `:focus-visible` and draws an
   * outline (a layer row's ring is drawn on its inner row), else what is missing.
   */
  focusShown(): Promise<string> {
    return this.page.evaluate(() => {
      const active = document.activeElement;
      if (!active || active === document.body) return "focus lost to the page";
      const name = `${active.tagName.toLowerCase()}.${active.className}`;
      if (!active.matches(":focus-visible")) return `${name} is not :focus-visible`;
      const ring = active.matches(".wc-layer")
        ? (active.querySelector(":scope > .wc-layer-row") ?? active)
        : active;
      const style = getComputedStyle(ring);
      return style.outlineStyle !== "none" && Number.parseFloat(style.outlineWidth) > 0
        ? "shown"
        : `${name} draws no outline`;
    });
  }

  /**
   * Opens `path` as it is (no share link): the Composer restores this browser's open design, or
   * stores a first one; the playground opens its component. Waits until the workbench is ready.
   */
  async start(path = "/composer") {
    await this.page.goto(path);
    await this.loaded();
  }
  /**
   * Opens `design` from a share link, as `open` does, but waits for the workbench as `start` does.
   */
  async openCopy(design: Design, path = "/composer") {
    await this.start(`${path}${shareHash(design)}`);
    await expect(this.saveState).toHaveAttribute("data-state", "link", SHORT);
    for (const node of design.nodes) await expect(this.layer(node.id)).toHaveCount(1, SHORT);
  }
  /**
   * Waits, after a navigation or a reload, until the workbench works. The stage is in the server's
   * HTML and shows before the page is hydrated; the save state shows once it has read the browser's
   * storage, so it is the sign. Both are part of loading the page and get its time: under parallel
   * workers, WebKit hydrates the dev build more than five seconds after the stage shows.
   */
  async loaded() {
    await expect(this.stage).toBeVisible({ timeout: 30000 });
    await expect(this.saveState).toBeVisible({ timeout: 30000 });
    await this.chunksLoaded();
    await this.frame();
  }
  /**
   * Waits until no code chunk the page asked for after it loaded is still on its way (webpack
   * adds a `script[data-webpack]` for each and removes it once the chunk ran or failed): the site's
   * search palette, say, which every page loads as soon as it is hydrated. A test that leaves the
   * page earlier (`goto`, `reload`) cancels that request, and Firefox reports it as a page error,
   * "Loading chunk … failed" (measured: Firefox, the dev build, eight workers, after `about:blank`).
   */
  async chunksLoaded() {
    await expect(this.page.locator("script[data-webpack]")).toHaveCount(0, { timeout: 30000 });
  }

  /** How the open design stands against storage: `.wc-save`, its `data-state` the state. */
  get saveState(): Locator {
    return this.page.locator(".wc-docbar .wc-save");
  }
  /** The open design's name field. */
  get nameField(): Locator {
    return this.page.locator("#wc-name");
  }
  /** The drawn design's text, whitespace collapsed. */
  async designText(): Promise<string> {
    return squash(await this.page.locator(".wc-design").innerText(SHORT));
  }

  /** Picks `item` from the design menu (in any language: the menu is found by its role). */
  async menu(item: string | RegExp) {
    await this.page.locator('.wc-docbar button[aria-haspopup="menu"]').click(SHORT);
    const name = typeof item === "string" ? { name: item, exact: true } : { name: item };
    await this.page.getByRole("menuitem", name).click(SHORT);
  }
  /**
   * The names of the stored designs the design menu lists, sorted (the menu's own order is not
   * asserted); the open one's mark is left out. The menu is closed again.
   */
  async designs(): Promise<string[]> {
    await this.page.locator('.wc-docbar button[aria-haspopup="menu"]').click(SHORT);
    await expect(this.page.getByRole("menuitem").first()).toBeVisible(SHORT);
    const names = (await this.page.getByRole("menuitemradio").allInnerTexts())
      .map((text) => squash(text).replace(/^●\s*/, ""))
      .sort();
    await this.page.keyboard.press("Escape");
    await expect(this.page.getByRole("menu")).toHaveCount(0, SHORT);
    return names;
  }

  /**
   * Replaces `navigator.clipboard.writeText` in the page with one that keeps what it is given, so
   * copying works in every browser without a clipboard permission (Firefox and WebKit grant none).
   * Lasts until the page reloads.
   */
  async catchClipboard() {
    await this.page.evaluate(() => {
      const copied: string[] = [];
      Reflect.set(window, "__copied", copied);
      const writeText = (text: string) => {
        copied.push(text);
        return Promise.resolve();
      };
      try {
        Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
      } catch {
        navigator.clipboard.writeText = writeText;
      }
    });
  }
  /** What the page copied last since `catchClipboard`; waits for something to be copied. */
  async copied(): Promise<string> {
    const last = () =>
      this.page.evaluate(() => {
        const copied: unknown = Reflect.get(window, "__copied");
        return Array.isArray(copied) && copied.length ? String(copied.at(-1)) : "";
      });
    await expect.poll(last, SHORT).not.toBe("");
    return last();
  }

  /**
   * Whether this browser lets a page write a file of the origin's private file system (OPFS) whole,
   * by `createWritable`: what folder sync needs of a directory handle.
   */
  folderWritable(): Promise<boolean> {
    return this.page.evaluate(async () => {
      try {
        const root = await navigator.storage.getDirectory();
        const handle = await root.getFileHandle("probe.txt", { create: true });
        if (typeof handle.createWritable !== "function") return false;
        const out = await handle.createWritable();
        await out.write("probe");
        await out.close();
        const text = await (await handle.getFile()).text();
        await root.removeEntry("probe.txt");
        return text === "probe";
      } catch {
        return false;
      }
    });
  }
  /**
   * Gives the page a folder picker before it loads: `showDirectoryPicker` hands over the origin's
   * private file system (OPFS), a real directory handle, instead of the native window no driver can
   * work. Counts how often it was asked (`__folderPicks`). Lasts for every page the test opens.
   */
  async fakeFolderPicker() {
    await this.page.addInitScript(() => {
      Reflect.set(window, "__folderPicks", 0);
      Reflect.set(window, "showDirectoryPicker", async () => {
        Reflect.set(window, "__folderPicks", Number(Reflect.get(window, "__folderPicks")) + 1);
        return navigator.storage.getDirectory();
      });
    });
  }
  /**
   * Gives the page, before it loads, a folder picker that hands over a folder held in the page's
   * memory: what folder sync needs of a directory handle, in any browser (for a state to scan, not
   * for what a real file system does).
   */
  async memoryFolderPicker() {
    await this.page.addInitScript(() => {
      const files = new Map<string, { text: string; at: number }>();
      const missing = () => new DOMException("No such file", "NotFoundError");
      const file = (name: string) => ({
        kind: "file",
        name,
        getFile: async () => {
          const held = files.get(name);
          if (!held) throw missing();
          return new File([held.text], name, { lastModified: held.at });
        },
        createWritable: async () => {
          let buffer = "";
          return {
            write: async (data: string) => {
              buffer += data;
            },
            close: async () => {
              files.set(name, { text: buffer, at: Date.now() });
            },
            abort: async () => undefined,
          };
        },
      });
      const folder = {
        kind: "directory",
        name: "memory",
        getFileHandle: async (name: string, options?: { create?: boolean }) => {
          if (!files.has(name) && !options?.create) throw missing();
          return file(name);
        },
      };
      Reflect.set(window, "showDirectoryPicker", async () => folder);
    });
  }
  /** The text of `name` in the picked folder (OPFS), or `null` when there is no such file. */
  folderText(name: string): Promise<string | null> {
    return this.page.evaluate(async (name) => {
      const root = await navigator.storage.getDirectory();
      try {
        return await (await (await root.getFileHandle(name)).getFile()).text();
      } catch {
        return null;
      }
    }, name);
  }
  /** Writes `text` as `name` in the picked folder, whole, as an agent's tool would. */
  async writeFolder(name: string, text: string) {
    await this.page.evaluate(
      async ([name, text]) => {
        const root = await navigator.storage.getDirectory();
        const out = await (await root.getFileHandle(name, { create: true })).createWritable();
        await out.write(text);
        await out.close();
      },
      [name, text] as const,
    );
  }
  /** Deletes `name` from the picked folder. */
  async removeFolderFile(name: string) {
    await this.page.evaluate(async (name) => {
      await (await navigator.storage.getDirectory()).removeEntry(name);
    }, name);
  }

  /** Switches the runtime of the Preview and Code views by its button. */
  async runtime(name: RuntimeName) {
    const button = this.bar.getByRole("button", { name, exact: true });
    await button.click(SHORT);
    await expect(button).toHaveAttribute("aria-pressed", "true", SHORT);
  }
  /** The Preview view's frame for `runtime`: its page is the runtime's own build. */
  preview(runtime: RuntimeName): FrameLocator {
    return this.page.frameLocator(`iframe.wc-preview[src$="/${runtime.toLowerCase()}.html"]`);
  }
  /** The Code view's code. */
  get code(): Locator {
    return this.page.locator("textarea.wc-code");
  }

  /** The entry to the design's accessibility diagnostics, in the bar above the workbench. */
  get diagnostics(): Locator {
    return this.page.locator(".wc-diagnostics-entry");
  }
  /** The list the entry opens. */
  get diagnosticsList(): Locator {
    return this.page.locator(".wc-diagnostics-pop");
  }
  /**
   * Records what the diagnostics show for nodes `ids` at every frame and after every change of
   * the page (a `MutationObserver`), from now on until the page reloads: whether a check is under
   * way, the entry's count, each node's mark on the canvas and the number on its layer row, how
   * many problems the open list holds. A mark gone for a moment between two checks is seen too:
   * read with `diagnosticsFrames`.
   */
  async watchDiagnostics(ids: readonly string[]) {
    await this.page.evaluate((ids) => {
      const frames: DiagnosticsFrame[] = [];
      Reflect.set(window, "__diagnostics", frames);
      const watching = () => Reflect.get(window, "__diagnostics") === frames;
      const record = () => {
        const list = document.querySelector(".wc-diagnostics-pop");
        frames.push({
          busy: document.querySelector(".wc-diagnostics")?.getAttribute("aria-busy") === "true",
          count:
            document.querySelector(".wc-diagnostics-entry")?.getAttribute("data-count") ?? null,
          marks: ids.map(
            (id) =>
              document
                .querySelector(`[data-flagged="${id}"]`)
                ?.textContent?.replace(/\s+/g, " ")
                .trim() ?? null,
          ),
          layers: ids.map(
            (id) =>
              document
                .querySelector(`[data-layer="${id}"] .wc-layer-issues`)
                ?.getAttribute("data-issues") ?? null,
          ),
          listed: list ? list.querySelectorAll("[data-diagnostic]").length : null,
          scrollY: window.scrollY,
        });
      };
      const tick = () => {
        if (!watching()) return;
        record();
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
      const changes = new MutationObserver(() => {
        if (watching()) record();
        else changes.disconnect();
      });
      changes.observe(document.body, {
        subtree: true,
        childList: true,
        attributes: true,
        characterData: true,
      });
    }, ids);
  }
  /**
   * Holds back what the page asks to run when it is idle (`requestIdleCallback`) until
   * `releaseIdle`: the workbench checks a change on an idle moment, so while held a change stays
   * "being checked" for as long as the test needs, instead of a race with the page's clock.
   */
  async holdIdle() {
    await this.page.evaluate(() => {
      const own = {
        request: Reflect.get(window, "requestIdleCallback"),
        cancel: Reflect.get(window, "cancelIdleCallback"),
      };
      const held = new Map<number, IdleRequestCallback>();
      let next = 1;
      Reflect.set(window, "requestIdleCallback", (callback: IdleRequestCallback) => {
        held.set(next, callback);
        return next++;
      });
      Reflect.set(window, "cancelIdleCallback", (id: number) => held.delete(id));
      Reflect.set(window, "__releaseIdle", () => {
        Reflect.set(window, "requestIdleCallback", own.request);
        Reflect.set(window, "cancelIdleCallback", own.cancel);
        for (const callback of held.values())
          callback({ didTimeout: true, timeRemaining: () => 0 });
        held.clear();
      });
    });
  }
  /** Runs what `holdIdle` held back, and lets the page's idle callbacks be again. */
  async releaseIdle() {
    await this.page.evaluate(() => (Reflect.get(window, "__releaseIdle") as () => void)());
  }
  /** The frames `watchDiagnostics` recorded so far. */
  diagnosticsFrames(): Promise<DiagnosticsFrame[]> {
    return this.page.evaluate(() => {
      const frames = Reflect.get(window, "__diagnostics") as DiagnosticsFrame[] | undefined;
      if (!frames) throw new Error("watchDiagnostics was not called on this page");
      return [...frames];
    });
  }

  /**
   * Core's `inspect` run over the whole page as it is now: every problem, with the design node its
   * instance's root is drawn in (`node`, null for one outside the design: the workbench's own).
   * The function is Core's own, bundled from the installed `@weiui/core` (`inspectSource`) and added
   * to the page once; nothing the workbench reports is read.
   */
  async inspect(): Promise<Inspected[]> {
    if (
      !(await this.page.evaluate(() => typeof Reflect.get(window, "__wuiInspect") === "function"))
    )
      await this.page.addScriptTag({ content: await inspectSource() });
    return this.page.evaluate(() => {
      const inspect = Reflect.get(window, "__wuiInspect") as (root: ParentNode) => {
        code: string;
        component: string;
        part: string;
        element: Element;
        root: Element;
      }[];
      const design = document.querySelector(".wc-design");
      const name = (element: Element) =>
        `${element.localName}${element.id ? `#${element.id}` : ""}${[...element.classList]
          .slice(0, 2)
          .map((each) => `.${each}`)
          .join("")}`;
      return inspect(document).map((problem) => {
        const holder = problem.root.closest("[data-genui-node]");
        return {
          code: problem.code,
          component: problem.component,
          part: problem.part,
          node: holder && design?.contains(holder) ? holder.getAttribute("data-genui-node") : null,
          element: name(problem.element),
        };
      });
    });
  }

  async undo() {
    await this.changes(() =>
      this.bar.getByRole("button", { name: "Undo", exact: true }).click(SHORT),
    );
  }
  async redo() {
    await this.changes(() =>
      this.bar.getByRole("button", { name: "Redo", exact: true }).click(SHORT),
    );
  }
}

/** What the diagnostics showed at one frame or change (`Scene.watchDiagnostics`); null: not there. */
export interface DiagnosticsFrame {
  /** A newer revision was being checked (`aria-busy` around the entry). */
  busy: boolean;
  /** The entry's `data-count`. */
  count: string | null;
  /** Each watched node's mark on the canvas (`⚠ 1`), in the order given. */
  marks: (string | null)[];
  /** Each watched node's number on its layer row (`data-issues`). */
  layers: (string | null)[];
  /** How many problems the open list held; null while it is closed. */
  listed: number | null;
  /** How far the page was scrolled (a scroll outside it closes the list). */
  scrollY: number;
}

/** One problem Core's `inspect` found on the page (`Scene.inspect`). */
export interface Inspected {
  code: string;
  component: string;
  part: string;
  /** The design node it belongs to; null when it is not the design's. */
  node: string | null;
  /** The element, as a short selector, to say which one in a failure. */
  element: string;
}

let bundled: Promise<string> | undefined;
/**
 * `@weiui/core/inspect` as one script for a page, built once per worker with the docs app's own
 * esbuild from what is installed: what the workbench imports, nothing written to disk.
 */
function inspectSource(): Promise<string> {
  bundled ??= import("esbuild").then(async ({ build }) => {
    const made = await build({
      stdin: {
        contents:
          'import { inspect } from "@weiui/core/inspect"; Reflect.set(globalThis, "__wuiInspect", inspect);',
        resolveDir: base.info().config.rootDir,
      },
      bundle: true,
      format: "iife",
      platform: "browser",
      write: false,
      logLevel: "silent",
    });
    return made.outputFiles[0]?.text ?? "";
  });
  return bundled;
}

/** The four runtimes, as the bar names them. */
export const RUNTIMES = ["React", "Vue", "Svelte", "Elements"] as const;
export type RuntimeName = (typeof RUNTIMES)[number];

/** Text with its whitespace collapsed and trimmed. */
export const squash = (text: string) => text.replace(/\s+/g, " ").trim();

/** A point at fractions of a box. */
export const at = (box: Box, inline: number, block: number): Point => ({
  x: box.x + box.width * inline,
  y: box.y + box.height * block,
});

/**
 * Every route the Composer's tests open or that their pages request, each with what shows it is
 * ready. Found by searching the twelve `composer-*.spec.ts` and this file for the paths they open
 * (`open`, `openCopy`, `openTall`, `start`, `goto`, the words' `composer` / `playground`), and the
 * workbench for what it loads: the palette's `summaries.json` (a route handler) and the four
 * runtimes' preview pages (`RuntimePreview.tsx`, static files the dev script builds). The pages a
 * share link opens (`/composer#design=…`) are `/composer`.
 */
const WARM_ROUTES: readonly { path: string; ready: "workbench" | "load" | "request" }[] = [
  { path: "/composer", ready: "workbench" },
  { path: "/zh/composer", ready: "workbench" },
  { path: "/playground?component=Button", ready: "workbench" },
  { path: "/zh/playground?component=Button", ready: "workbench" },
  { path: "/composer/summaries.json", ready: "request" },
  { path: "/composer-preview/react.html", ready: "load" },
  { path: "/composer-preview/vue.html", ready: "load" },
  { path: "/composer-preview/svelte.html", ready: "load" },
  { path: "/composer-preview/elements.html", ready: "load" },
];

const WARM_PASSES = 4;
const WARM_TRIES = 5;

/**
 * Errors `next dev` causes by reloading or navigating a page that is still loading, when another
 * route compiles for the first time: Playwright's "interrupted by another navigation to ..."
 * (measured in WebKit), and the same family when the reload closes or detaches what the call used:
 * "Navigation failed because page was closed", "frame was detached", "net::ERR_ABORTED",
 * "Execution context was destroyed" (not all seen yet; same cause). Anything else is a failure.
 */
const INTERRUPTED =
  /interrupted by another navigation|Navigation failed because page was closed|frame was detached|net::ERR_ABORTED|Execution context was destroyed/;

/**
 * Opens one warm-up route until it loads without being interrupted, at most `WARM_TRIES` tries.
 * Returns how many tries were interrupted. A route still interrupted at the last try, or failing
 * in any other way, throws with its name and the last error. Warm-up, not a test assertion.
 */
async function warmRoute(
  page: Page,
  context: BrowserContext,
  { path, ready }: (typeof WARM_ROUTES)[number],
): Promise<number> {
  let interrupted = 0;
  let last = "";
  while (interrupted < WARM_TRIES) {
    try {
      if (ready === "request") {
        const response = await context.request.get(path);
        expect(response.ok(), `warm-up: ${path}`).toBe(true);
        return interrupted;
      }
      await page.goto(path, { waitUntil: "load" });
      if (ready === "workbench") {
        // Hydrated once the save state shows (see `Scene.loaded`).
        await expect(page.locator(".wc-stage")).toBeVisible({ timeout: 120000 });
        await expect(page.locator(".wc-docbar .wc-save")).toBeVisible({ timeout: 120000 });
      }
      return interrupted;
    } catch (error) {
      last = error instanceof Error ? error.message : String(error);
      if (!INTERRUPTED.test(last)) throw error;
      interrupted += 1;
    }
  }
  throw new Error(`warm-up: ${path} still interrupted after ${WARM_TRIES} tries: ${last}`);
}

export const test = base.extend<{ scene: Scene; webkitTime: undefined }, { warmRoutes: undefined }>(
  {
    /**
     * Once per worker, before its first test: every route of `WARM_ROUTES` opened until it works, so
     * none is compiled for the first time while a test runs. Under `next dev` a route's first
     * compile makes the dev server reload the pages already open; the old page's pending chunk
     * requests are cancelled and throw "Loading chunk … failed", which the page-error check of
     * whichever test was running then caught (seen in WebKit and Firefox). Not done against the
     * production build (`PLAYWRIGHT_PRODUCTION`), which compiles nothing. Its own page errors —
     * exactly those reloads — belong to no test and are not collected.
     */
    warmRoutes: [
      async ({ browser }, use, workerInfo) => {
        if (!process.env.PLAYWRIGHT_PRODUCTION) {
          const baseURL = workerInfo.project.use.baseURL;
          const context = await browser.newContext({ baseURL });
          await context.route("**/*", (route) =>
            LOCAL.has(new URL(route.request().url()).hostname) ? route.continue() : route.abort(),
          );
          const page = await context.newPage();
          const began = Date.now();
          // A pass opens every route. A pass in which none was interrupted shows nothing compiled
          // anew (another worker's first compile reloads this worker's open page too), so passes
          // repeat until one is clean, at most `WARM_PASSES`. Only a route that never loads fails.
          let passes = 0;
          let interrupted = 0;
          for (let clean = false; !clean && passes < WARM_PASSES; ) {
            passes += 1;
            clean = true;
            for (const route of WARM_ROUTES) {
              const count = await warmRoute(page, context, route);
              interrupted += count;
              if (count > 0) clean = false;
            }
          }
          process.stderr.write(
            `composer warm-up (worker ${workerInfo.workerIndex}, ${workerInfo.project.name}): ${WARM_ROUTES.length} routes in ${Date.now() - began} ms (${passes} passes, ${interrupted} interrupted)\n`,
          );
          await context.close();
        }
        await use(undefined);
      },
      { scope: "worker", auto: true, timeout: 300000 },
    ],
    /**
     * Every Composer test gets three times its time in WebKit, here and nowhere else. WebKit runs the
     * dev build's script about three times slower than Chromium: each click that redraws the
     * workbench takes it 260-590 ms against 40-170 ms, a load ~2.5 s against ~1.4 s (Windows, one
     * worker). A test that reads the document six times takes 15-16 s there against 5-6 s in
     * Chromium, and past the default 30 s with two workers or a busy machine (19-28 s measured
     * before, a reload or a second page up to 12 s more).
     */
    webkitTime: [
      async ({ browserName }, use, testInfo) => {
        testInfo.slow(browserName === "webkit", "WebKit runs the dev build about 3× slower");
        await use(undefined);
      },
      { auto: true },
    ],
    context: async ({ context }, use) => {
      await context.route("**/*", (route) =>
        LOCAL.has(new URL(route.request().url()).hostname) ? route.continue() : route.abort(),
      );
      await use(context);
    },
    scene: async ({ page }, use) => {
      const scene = new Scene(page);
      await use(scene);
      expect(scene.errors, "page errors").toEqual([]);
    },
  },
);

export { expect };
