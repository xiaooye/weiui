/*
 * An element's own box in a real browser. A custom element is an inline box unless CSS says
 * otherwise; where `<wui-x>` holds its component's root (the `<button>`, `<form>`, `<h2>` the other
 * runtimes render as the component), the element's box is the component's outer box: what a Stack
 * or a Grid lays out, what a consumer's margin or width is put on. So it has to be the box the root
 * is on React, Vue and Svelte: measured here against React, to a pixel, in the block flow, a
 * paragraph, a column Stack and a one-column Grid, and given a margin and a width.
 */
import { readdirSync, readFileSync } from "node:fs";
import { expect, type Page, test } from "@playwright/test";
import { engineMissing, RUNTIMES } from "./harness";

test.skip(({ browserName }) => engineMissing(browserName) !== undefined, "engine not installed");

const PARENTS = ["flow", "text", "stack", "grid", "styled", "full"] as const;
type Parent = (typeof PARENTS)[number];

/**
 * A component: the fixture it is in, its root's selector on every runtime, its element on Elements
 * (the first one in the fixture is measured), what shows the fixture is mounted, the parents it is
 * measured in, and a class that makes it full width.
 */
interface Case {
  readonly name: string;
  readonly fixture: string;
  readonly root: string;
  readonly host: string;
  readonly ready?: string;
  readonly parents?: readonly Parent[];
  readonly full?: string;
}

const CASES: readonly Case[] = [
  {
    name: "Button",
    fixture: "button",
    root: ".wui-button",
    host: "wui-button",
    full: "wui-button--full-width",
  },
  {
    name: "Button iconOnly",
    fixture: "button-icons",
    root: ".wui-button--icon-only",
    host: "wui-button:has(> .wui-button--icon-only)",
    // Its square is its least size: a Stack or a Grid does not stretch it, a width put on it does.
    parents: ["flow", "text", "stack", "grid", "styled"],
  },
  {
    name: "CommandPalette",
    fixture: "command-palette",
    root: ".wui-command",
    host: "wui-command-palette",
    ready: "Open commands",
  },
  { name: "Form", fixture: "form-validation", root: "form.wui-form", host: "wui-form" },
  { name: "Heading", fixture: "typography", root: ".wui-heading", host: "wui-heading" },
  { name: "Kbd", fixture: "kbd-shortcut", root: ".wui-kbd", host: "wui-kbd" },
  { name: "Label", fixture: "typography", root: ".wui-label", host: "wui-label" },
  { name: "Link", fixture: "link", root: ".wui-link", host: "wui-link" },
  {
    name: "PromptInput",
    fixture: "ai-prompt",
    root: '[data-wui-component="prompt-input"][data-part="root"]',
    host: "wui-prompt-input",
  },
  { name: "Text", fixture: "typography", root: ".wui-text", host: "wui-text" },
];

interface Box {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

/** In one parent: the component's outer box, its root's own box, and the parent's height. */
interface Measured {
  readonly frame: Box;
  readonly root: Box;
  readonly parent: number;
  readonly inline: boolean;
  readonly none: boolean;
}

/**
 * The component in each parent, measured from the parent's corner: it is moved into a 600px-wide
 * parent at the top of the page. The outer box is the element's on Elements and the root's on the
 * others. `text` is a paragraph; `styled` the flow with a margin and a width put on the outer box,
 * as a consumer puts them; `full` the flow with the root made full width.
 */
const measure = async (
  page: Page,
  runtime: string,
  each: Case,
  parents: readonly Parent[],
): Promise<Record<Parent, Measured>> => {
  await page.goto(`/${runtime}.html?fixture=${each.fixture}`);
  if (each.ready === undefined)
    await page.locator(each.root).first().waitFor({ state: "attached" });
  else await page.getByRole("button", { name: each.ready, exact: true }).waitFor();
  await page.evaluate(
    () => new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve, 0))),
  );
  return page.evaluate(
    ({ root: selector, host, parents, runtime, full }) => {
      const root = document.querySelector<HTMLElement>(selector);
      const frame =
        runtime === "elements" ? (document.querySelector<HTMLElement>(host) ?? root) : root;
      const zero = { x: 0, y: 0, width: 0, height: 0 };
      const out: Record<string, unknown> = {};
      for (const parent of parents) {
        const box = document.createElement(parent === "text" ? "p" : "div");
        box.style.cssText = "inline-size: 600px; margin: 0; padding: 0; border: 0;";
        if (parent === "stack") box.className = "wui-stack";
        if (parent === "grid") {
          box.className = "wui-grid";
          box.style.gridTemplateColumns = "repeat(1, minmax(0, 1fr))";
        }
        document.body.prepend(box);
        if (frame) {
          frame.style.marginBlock = parent === "styled" ? "12px" : "";
          frame.style.inlineSize = parent === "styled" ? "300px" : "";
          if (full !== undefined) root?.classList.toggle(full, parent === "full");
          box.append(frame);
        }
        const outer = box.getBoundingClientRect();
        const of = (node: HTMLElement | null) => {
          if (!node) return zero;
          const inner = node.getBoundingClientRect();
          return {
            x: inner.left - outer.left,
            y: inner.top - outer.top,
            width: inner.width,
            height: inner.height,
          };
        };
        out[parent] = {
          // An element with no box (`display: contents`): what it holds is the component's box.
          frame: of(frame && getComputedStyle(frame).display === "contents" ? root : frame),
          root: of(root),
          parent: outer.height,
          inline: root !== null && getComputedStyle(root).display === "inline",
          none: root === null,
        };
      }
      return out as never;
    },
    { root: each.root, host: each.host, parents, runtime, full: each.full },
  );
};

const TOLERANCE = 1;

for (const each of CASES) {
  const parents = (each.parents ?? PARENTS).filter(
    (parent) => parent !== "full" || each.full !== undefined,
  );
  for (const runtime of RUNTIMES.filter((one) => one !== "react"))
    test(`${runtime} ${each.name} host box: in ${parents.join(", ")}, the box React's root has, to 1px`, async ({
      page,
    }) => {
      const reference = await measure(page, "react", each, parents);
      const measured = await measure(page, runtime, each, parents);
      const off: string[] = [];
      const compare = (where: string, a: Box, b: Box) => {
        for (const key of ["x", "y", "width", "height"] as const)
          if (Math.abs(a[key] - b[key]) > TOLERANCE)
            off.push(`${where} ${key}: ${a[key].toFixed(1)} (React ${b[key].toFixed(1)})`);
      };
      for (const parent of parents) {
        const ours = measured[parent];
        const theirs = reference[parent];
        if (Math.abs(ours.parent - theirs.parent) > TOLERANCE)
          off.push(
            `${parent} parent height: ${ours.parent.toFixed(1)} (React ${theirs.parent.toFixed(1)})`,
          );
        // Not rendered on React (a closed palette): the element takes no room either.
        if (theirs.none) {
          if (ours.frame.height > TOLERANCE)
            off.push(`${parent} frame height: ${ours.frame.height}`);
          continue;
        }
        // An inline root in the flow is its own box on every runtime: an inline box's rectangle is
        // its font's, not the room it takes.
        if (!(theirs.inline && ours.inline && ["flow", "text", "styled"].includes(parent)))
          compare(`${parent} frame`, ours.frame, theirs.frame);
        compare(`${parent} root`, ours.root, theirs.root);
      }
      expect([...new Set(off)], `${runtime} ${each.name} against React`).toEqual([]);
    });
}

/** Every `<wui-*>` Elements defines, read from its sources. */
const hostTags = (): string[] => {
  const tags = new Set<string>();
  for (const dir of ["../elements/src", "../elements/src/ai"]) {
    const base = new URL(`../${dir}/`, import.meta.url);
    for (const file of readdirSync(base))
      if (file.endsWith(".ts"))
        for (const match of readFileSync(new URL(file, base), "utf8").matchAll(
          /define[A-Za-z]*\(\s*"(wui-[a-z-]+)"/g,
        ))
          tags.add(match[1] as string);
  }
  return [...tags].sort();
};

/** Elements whose root is a block or an atomic inline box, whatever the consumer writes in them. */
const BOXED = ["wui-button", "wui-form", "wui-heading", "wui-kbd", "wui-prompt-input"];

test("elements host display: an element whose root is a block or an atomic inline box is not an inline box", async ({
  page,
}) => {
  const tags = hostTags();
  expect(tags.length, "the elements found").toBeGreaterThan(50);
  await page.goto("/elements.html?fixture=button");
  await page.locator("wui-button").first().waitFor({ state: "attached" });
  const found = await page.evaluate(async (tags) => {
    const box = document.createElement("div");
    document.body.prepend(box);
    for (const tag of tags) box.append(document.createElement(tag));
    await new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve, 0)));
    return Array.from(box.children, (host) => [host.localName, getComputedStyle(host).display]);
  }, tags);
  const inline = found.filter(([, display]) => display === "inline").map(([tag]) => tag);
  test.info().annotations.push({ type: "inline elements", description: inline.join(" ") });
  for (const tag of BOXED) expect(inline, `${tag} is an inline box`).not.toContain(tag);
});

/** One component as a page shows it in a fixture: its outer box's display and size. */
interface Shown {
  readonly fixture: string;
  /** Its outer element's `data-wui-component`, and `data-part` where that names the element. */
  readonly component: string;
  readonly part: string | null;
  /** `null`: nothing of it is on the page (React renders the component without an element). */
  readonly display: string | null;
  readonly width: number;
  readonly height: number;
}

/**
 * Every `<wui-*>` in the fixtures of the Elements page, the first of each where it first appears,
 * and React's element of the same component and part in the same fixture (the first; for an
 * element that carries no part, the component's outermost): their display and their box, in the
 * fixture as it stands. An element whose display is `contents` has no box: the outermost element
 * of its component inside it is measured.
 */
const survey = (
  page: Page,
  wanted: Readonly<Record<string, Shown>> | null,
  fixtures: readonly string[] = [],
) =>
  page.evaluate(
    async ({ tags, wanted, fixtures }) => {
      const wui = (
        window as unknown as { __wui: { fixtures: string[]; show(f: string): Promise<void> } }
      ).__wui;
      const frame = () =>
        new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve, 0)));
      // The boxes as laid out: a turning spinner's rectangle is its rotation's, not its box.
      const still = document.createElement("style");
      still.textContent = "*, *::before, *::after { animation: none !important; }";
      document.head.append(still);
      const shown = (
        fixture: string,
        component: string,
        part: string | null,
        node: Element | null,
      ) => {
        if (node === null) return { fixture, component, part, display: null, width: 0, height: 0 };
        const box = node.getBoundingClientRect();
        return {
          fixture,
          component,
          part,
          display: getComputedStyle(node).display,
          width: box.width,
          height: box.height,
        };
      };
      // A component's outermost element: the first of it with none of it around (React's
      // dialog's trigger, where the dialog renders no element of its own).
      const rootOf = (component: string, within: ParentNode) =>
        Array.from(within.querySelectorAll(`[data-wui-component="${component}"]`)).find(
          (node) =>
            node.parentElement?.closest(`[data-wui-component="${component}"]`) === null ||
            !within.contains(
              node.parentElement?.closest(`[data-wui-component="${component}"]`) ?? null,
            ) ||
            node.parentElement?.closest(`[data-wui-component="${component}"]`) === within,
        ) ?? null;
      const out: Record<string, unknown> = {};
      if (wanted === null) {
        for (const fixture of wui.fixtures.filter((one) => fixtures.includes(one))) {
          await wui.show(fixture);
          await frame();
          for (const tag of tags) {
            if (tag in out) continue;
            const host = document.querySelector(tag);
            if (host === null) continue;
            const component =
              (customElements.get(tag) as unknown as { family?: { t: string } } | undefined)?.family
                ?.t ?? tag.slice(4);
            // (Or its first element: a skeleton's lines, which carry no component on Elements.)
            const outer =
              getComputedStyle(host).display === "contents"
                ? (rootOf(component, host) ?? host.firstElementChild)
                : host;
            // Its element as a part of its own component's or another's (a sidebar's submenu).
            const named = outer?.getAttribute("data-wui-component");
            out[tag] = {
              ...(named
                ? shown(fixture, named, outer?.getAttribute("data-part") ?? null, outer ?? null)
                : shown(fixture, component, null, outer ?? null)),
              display: getComputedStyle(host).display,
            };
            if (outer !== host) {
              const box = outer?.getBoundingClientRect();
              out[tag] = {
                ...(out[tag] as object),
                width: box?.width ?? 0,
                height: box?.height ?? 0,
              };
            }
          }
        }
        return out as Record<string, Shown>;
      }
      for (const fixture of new Set(Object.values(wanted).map((each) => each.fixture))) {
        await wui.show(fixture);
        await frame();
        for (const [tag, each] of Object.entries(wanted))
          if (each.fixture === fixture)
            out[tag] = shown(
              fixture,
              each.component,
              each.part,
              each.part === null
                ? rootOf(each.component, document)
                : document.querySelector(
                    `[data-wui-component="${each.component}"][data-part="${each.part}"]`,
                  ),
            );
      }
      return out as Record<string, Shown>;
    },
    { tags: hostTags(), wanted, fixtures },
  );

/**
 * Elements whose component React renders with no root of its own (an overlay around its trigger,
 * a provider): the element has no box either (`display: contents`), so that what it holds is laid
 * out as React lays it out. (No role is lost: none of them has one.)
 */
const ROOTLESS = "contents";

/**
 * What the survey finds that is not the element's own box, each with its cause: listed until the
 * cause is fixed (an entry that no longer differs fails).
 */
const NOT_THE_HOST: Readonly<Record<string, string>> = {
  "wui-checkbox":
    "the row React renders around the input and its label (`.wui-checkbox__row`) is not made where the consumer writes both: they stack (81×68, React 109×44)",
  "wui-breadcrumb":
    "the consumer's `<ol>` is not taken as the list part (no `.wui-breadcrumb__list`): its items stack (160px, React 44px)",
  "wui-button-group":
    "React wraps each button's text in `.wui-button-label`, Elements does not: 0.7px a button (219.4px, React 217.4px)",
  "wui-select": "React's fixture renders Select's unstyled parts: its trigger has no class",
  "wui-combobox": "React's fixture renders Combobox's unstyled parts: its input has no class",
};

/** How a box takes part in the layout around it: `inline`-level, `block`-level, or none. */
const outerDisplay = (display: string) =>
  display === "none" || display === "contents"
    ? display
    : display.startsWith("inline")
      ? "inline"
      : "block";

test("elements host boxes: every element in a fixture has the display and the box React's root has, to 1px", async ({
  page,
}) => {
  test.setTimeout(240_000);
  // The fixtures both pages have.
  await page.goto("/react.html");
  await page.waitForFunction(() => "__wui" in window);
  const shared = await page.evaluate(
    () => (window as unknown as { __wui: { fixtures: string[] } }).__wui.fixtures,
  );
  await page.goto("/elements.html");
  await page.waitForFunction(() => "__wui" in window);
  const elements = await survey(page, null, shared);
  await page.goto("/react.html");
  await page.waitForFunction(() => "__wui" in window);
  const react = await survey(page, elements);
  const off: string[] = [];
  for (const [tag, ours] of Object.entries(elements)) {
    const theirs = react[tag];
    const where = `${tag} (${ours.fixture})`;
    if (theirs === undefined || theirs.display === null) {
      if (ours.display !== ROOTLESS && ours.display !== "none")
        off.push(`${where}: display ${ours.display}, where React renders no root (${ROOTLESS})`);
      continue;
    }
    // Its outer display (an inline-level or a block-level box): what is inside is the root's.
    if (
      ours.display !== "contents" &&
      outerDisplay(ours.display ?? "none") !== outerDisplay(theirs.display)
    )
      off.push(`${where}: display ${ours.display} (React ${theirs.display})`);
    for (const key of ["width", "height"] as const)
      if (Math.abs(ours[key] - theirs[key]) > TOLERANCE)
        off.push(`${where}: ${key} ${ours[key].toFixed(1)} (React ${theirs[key].toFixed(1)})`);
  }
  const unseen = hostTags().filter((tag) => !(tag in elements));
  test.info().annotations.push({ type: "elements in no fixture", description: unseen.join(" ") });
  const known = Object.keys(NOT_THE_HOST);
  expect(
    off.filter((line) => !known.includes(line.split(" ")[0] as string)),
    "elements against React's element in the same fixture",
  ).toEqual([]);
  // A difference listed for its cause that is gone: its entry comes off.
  expect(
    known.filter((tag) => !off.some((line) => line.startsWith(`${tag} `))),
    "listed differences no longer found",
  ).toEqual([]);
});

/*
 * The accessibility tree, as the browser builds it, the same on every runtime: an element that
 * holds a native element with the semantics adds no role of its own (no extra or doubled node),
 * and one that stands in for its root's container (a `<nav>`, a `<ul>`) has that container's role.
 */
const TREES = [
  // Elements whose element stands in for a container with a role of itself (HTML-AAM).
  "app-bar",
  "bottom-nav",
  "breadcrumb",
  "breadcrumb-collapsed",
  "pagination",
  "sidebar",
  "timeline",
  "ai-message-list",
  // Elements whose element is the root Core gives a role.
  "button-group",
  "tree-view",
  "transfer",
  "layout",
  "status",
  // (Not "alert": its dismiss button's glyph is out of React's tree and in the others'.)
  "input-otp",
  "rating",
  "radio-group",
  "toggle-group",
  "calendar",
  "color-picker",
  "speed-dial",
  "ai-tool-call",
  "ai-usage-meter",
  "ai-message-feedback",
  "ai-response-error",
  "ai-prompt-suggestions",
  // Elements that hold the native element with the semantics.
  "button",
  "link",
  "typography",
  "form-validation",
  "kbd-shortcut",
  "ai-prompt",
];

const tree = async (page: Page, runtime: string, fixture: string) => {
  await page.goto(`/${runtime}.html?fixture=${fixture}`);
  await page.locator("[data-wui-component]").first().waitFor({ state: "attached" });
  await page.evaluate(
    () => new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve, 0))),
  );
  // The page's own live regions, empty until something is announced, are made as the page starts
  // on one runtime and at its first announcement on another: not a component's node.
  return (await page.locator("body").ariaSnapshot())
    .split("\n")
    .filter((line) => !/^\s*- (status|alert)$/.test(line))
    .join("\n");
};

for (const fixture of TREES)
  for (const runtime of RUNTIMES.filter((one) => one !== "react"))
    test(`${runtime} host roles: the accessibility tree of the ${fixture} fixture is React's`, async ({
      page,
    }) => {
      const reference = await tree(page, "react", fixture);
      expect(await tree(page, runtime, fixture)).toBe(reference);
    });

/**
 * An Input's prefix and suffix, in a real browser: in the group around the input, the prefix at its
 * start and the suffix at its end, on the input's line, neither over it — and, beside React, each
 * where React's is in the group, to 1px.
 */
const affixBoxes = async (page: Page, runtime: string) => {
  await page.goto(`/${runtime}.html?fixture=input-affixes`);
  await page.getByRole("textbox", { name: "Price" }).waitFor();
  await page.evaluate(
    () => new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve, 0))),
  );
  return page.evaluate(() => {
    const input = document.querySelector<HTMLElement>("input.wui-input");
    const group = input?.closest<HTMLElement>('[data-part="group"]') ?? null;
    const outer = group?.getBoundingClientRect();
    const of = (node: Element | null | undefined) => {
      if (!node || !outer || !group?.contains(node)) return null;
      const box = node.getBoundingClientRect();
      return { x: box.left - outer.left, y: box.top - outer.top, w: box.width, h: box.height };
    };
    return {
      group: outer ? { w: outer.width, h: outer.height } : null,
      prefix: of(document.querySelector(".wui-input-group__prefix")),
      input: of(input),
      suffix: of(document.querySelector(".wui-input-group__suffix")),
    };
  });
};

for (const runtime of RUNTIMES)
  test(`${runtime} Input affixes: the prefix before the input and the suffix after it, in its group, on its line${runtime === "react" ? "" : ", where React's are"}`, async ({
    page,
  }) => {
    const ours = await affixBoxes(page, runtime);
    const { group, prefix, input, suffix } = ours;
    expect(group, "the input's group").not.toBeNull();
    expect(prefix, "the prefix in the group").not.toBeNull();
    expect(suffix, "the suffix in the group").not.toBeNull();
    if (!group || !prefix || !input || !suffix) return;
    for (const [name, box] of [
      ["prefix", prefix],
      ["suffix", suffix],
    ] as const) {
      expect(box.w * box.h, `the ${name} takes room`).toBeGreaterThan(0);
      // On the input's line: its middle within the input's height.
      const middle = box.y + box.h / 2;
      expect(
        middle >= input.y && middle <= input.y + input.h,
        `the ${name} is on the input's line`,
      ).toBe(true);
    }
    expect(prefix.x + prefix.w, "the prefix ends where the input starts, or before").toBeLessThan(
      input.x + TOLERANCE,
    );
    expect(suffix.x, "the suffix starts where the input ends, or after").toBeGreaterThan(
      input.x + input.w - TOLERANCE,
    );
    if (runtime === "react") return;
    const reference = await affixBoxes(page, "react");
    const off: string[] = [];
    for (const name of ["group", "prefix", "input", "suffix"] as const) {
      const a = ours[name] as Record<string, number> | null;
      const b = reference[name] as Record<string, number> | null;
      for (const key of Object.keys(b ?? {}))
        if (!a || !b || Math.abs((a[key] as number) - (b[key] as number)) > TOLERANCE)
          off.push(`${name} ${key}: ${a?.[key]?.toFixed(1)} (React ${b?.[key]?.toFixed(1)})`);
    }
    expect(off, `${runtime} Input affixes against React`).toEqual([]);
  });

/** A Breadcrumb's separators with nothing given for them: what each runtime draws by default. */
for (const runtime of RUNTIMES)
  test(`${runtime} Breadcrumb separator: by default "/", hidden from the accessibility tree and out of every name`, async ({
    page,
  }) => {
    await page.goto(`/${runtime}.html?fixture=breadcrumb`);
    const nav = page.getByRole("navigation", { name: "Breadcrumb" });
    await nav.waitFor();
    const separators = await nav.locator(".wui-breadcrumb__separator").evaluateAll((nodes) =>
      nodes.map((node) => ({
        text: node.textContent?.trim(),
        hidden: node.closest('[aria-hidden="true"]') !== null,
      })),
    );
    expect(separators, "two separators, each a hidden /").toEqual([
      { text: "/", hidden: true },
      { text: "/", hidden: true },
    ]);
    const snapshot = await nav.ariaSnapshot();
    expect(snapshot.replace(/\/url: .*/g, "").includes("/"), "a / in the accessibility tree").toBe(
      false,
    );
    for (const name of ["Home", "Products"])
      await expect(nav.getByRole("link", { name, exact: true })).toHaveAccessibleName(name);
  });
