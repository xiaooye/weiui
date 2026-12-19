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

/**
 * A root that is an inline box (a label) is in the flow and in a line of text only: in a Stack or
 * a Grid React's root is itself the item, while `<wui-label>`, kept inline so the label stays in
 * its line of text, is an item whose line is the element's (see the report of this change).
 */
const INLINE: readonly Parent[] = ["flow", "text", "styled"];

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
    // Its square is its size: a width put on `<wui-button>` does not reach a button sized in both
    // directions (on React a width written on the button itself would).
    parents: ["flow", "text", "stack", "grid"],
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
  {
    name: "Label",
    fixture: "typography",
    root: ".wui-label",
    host: "wui-label",
    parents: INLINE,
  },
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
          frame: of(frame),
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
