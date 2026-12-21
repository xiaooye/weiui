/*
 * Hydration (F-4), Elements' way: a server sends each behavior fixture's HTML — declarative light
 * DOM, parsed before any element is defined — and the page's script then upgrades it. Upgrading
 * keeps what the server sent: every node is the same node, under the same parent, in the same
 * order (only what an element makes, `data-wui-generated`, may stand between), and no text the
 * server sent is there twice. Then each component's first scenario runs on what was upgraded.
 * What is covered is derived: the components `@weiui/core/registry` says Elements has, against
 * the scenarios and the elements written in the fixtures.
 */
import {
  behaviorScenarios,
  createDomDriver,
  type RuntimeAdapter,
  type Scenario,
  tagScenario,
} from "@weiui/scenarios";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { listComponentsForFramework } from "../../../core/src/registry";
import { elementsAdapter, installScenarioClock, removeScenarioClock } from "./driver";
import { elementsFixtures } from "./fixtures";
import { TAGS } from "./run";

type Placed = [node: Node, parent: Node | null];

/** Every node under `root`, with its parent, in document order. */
function layout(root: Node): Placed[] {
  const found: Placed[] = [];
  const walk = (node: Node) => {
    for (const child of Array.from(node.childNodes)) {
      found.push([child, node]);
      walk(child);
    }
  };
  walk(root);
  return found;
}

/** The server's text, each piece once per time it was sent: none of it an element made. */
function sentText(root: Node): string[] {
  return layout(root)
    .map(([node]) => node)
    .filter(
      (node): node is Text =>
        node.nodeType === 3 &&
        (node.textContent ?? "").trim() !== "" &&
        node.parentElement?.closest("[data-wui-generated]") == null,
    )
    .map((node) => (node.textContent ?? "").trim())
    .sort();
}

/** What upgrading did to the server's markup, last mount: each a sentence, none expected. */
let problems: string[] = [];

/**
 * Parses the fixture's HTML where no element is defined (a document of its own, as the page is
 * before its script runs), moves the parsed nodes into the page, where the defined elements
 * upgrade them, and compares what is there once the upgrade has settled.
 */
const upgradingAdapter: RuntimeAdapter = {
  ...elementsAdapter,
  async mount(fixture, container) {
    const found = elementsFixtures[fixture as keyof typeof elementsFixtures];
    if (found === undefined) throw new Error(`Elements has no fixture "${fixture}"`);
    const sent = document.implementation.createHTMLDocument("");
    sent.body.innerHTML = found.html;
    const before = layout(sent.body).map(
      ([node, parent]): Placed => [node, parent === sent.body ? container : parent],
    );
    const text = sentText(sent.body);
    const portalled = new Set<Node>(
      Array.from(sent.body.querySelectorAll("wui-portal:not([disabled]) *")).flatMap((element) => [
        element,
        ...Array.from(element.childNodes),
      ]),
    );
    container.append(...Array.from(sent.body.childNodes));
    for (const [id, values] of Object.entries(found.properties))
      Object.assign(container.querySelector(`[id="${id}"]`) as HTMLElement, values);
    const unwire = found.wire?.(container);
    await elementsAdapter.settle(() => undefined);
    const after = layout(container);
    // What a portal holds is moved by contract (into the body, or its `to`): the same nodes,
    // still on the page; everything else stays where the server put it.
    const portaled = (node: Node) => portalled.has(node);
    const known = new Set(before.map(([node]) => node));
    const still = after.filter(([node]) => known.has(node) && !portaled(node));
    const stay = before.filter(([node]) => !portaled(node));
    const lost = before.filter(([node]) => !node.isConnected);
    if (lost.length > 0)
      problems.push(
        `${lost.length} node(s) the server sent are gone, the first: ${nameOf(lost[0]?.[0])}`,
      );
    const at = stay.findIndex(
      ([node, parent], index) => node !== still[index]?.[0] || parent !== still[index]?.[1],
    );
    if (lost.length === 0 && at !== -1)
      problems.push(`a node the server sent moved: ${nameOf(stay[at]?.[0])}`);
    const twice = repeated(sentText(document.body), text);
    if (twice.length > 0)
      problems.push(`text the server sent is there again: ${twice.join(" | ")}`);
    for (const element of container.querySelectorAll("*"))
      if (element.localName.startsWith("wui-") && !element.matches(":defined"))
        problems.push(`<${element.localName}> was not upgraded`);
    return () => {
      unwire?.();
      container.replaceChildren();
    };
  },
};

function nameOf(node: Node | undefined): string {
  if (node === undefined) return "nothing";
  if (node.nodeType === 3) return `text "${(node.textContent ?? "").trim().slice(0, 40)}"`;
  const element = node as Element;
  return `<${element.localName}${element.id ? ` id="${element.id}"` : ""}${element.getAttribute("data-part") ? ` data-part="${element.getAttribute("data-part")}"` : ""}>`;
}

/** The pieces of `before` that `after` holds more often: server text that is there twice. */
function repeated(after: string[], before: string[]): string[] {
  const count = (list: string[], each: string) => list.filter((one) => one === each).length;
  return [...new Set(before)].filter((each) => count(after, each) > count(before, each));
}

const driver = createDomDriver(upgradingAdapter);
beforeEach(() => {
  problems = [];
  installScenarioClock();
});
afterEach(async () => {
  await driver.cleanup();
  removeScenarioClock();
  // What an element put in the body (a portal's content, a toaster) goes with its test.
  document.body.replaceChildren();
});

/** Each fixture, with the first scenario that mounts it: the one that runs on its hydrated markup. */
const firstScenarios = new Map<string, { component: string; scenario: Scenario }>();
for (const { component, scenarios } of behaviorScenarios)
  for (const scenario of scenarios)
    if (!firstScenarios.has(scenario.fixture))
      firstScenarios.set(scenario.fixture, { component, scenario });

describe("hydration: every fixture, then the first scenario that mounts it, on the upgraded server markup", () => {
  for (const fixture of Object.keys(elementsFixtures)) {
    const first = firstScenarios.get(fixture);
    it(
      first === undefined
        ? `"${fixture}" (no scenario mounts it)`
        : `"${fixture}": ${first.component}: ${first.scenario.title}`,
      async ({ task }) => {
        let failure: unknown;
        try {
          if (first === undefined) await driver.mount(fixture);
          else {
            tagScenario(task, `${first.component}/${first.scenario.id}`);
            await first.scenario.run(driver);
          }
        } catch (error) {
          failure = error;
        }
        // What hydrating said first: a scenario that fails after a mismatch fails because of it.
        expect(problems).toEqual([]);
        if (failure !== undefined) throw failure;
      },
    );
  }
});

describe("hydration: coverage", () => {
  it("every component Elements has is upgraded from a fixture, or is a part of one that is", () => {
    const covered = new Set(
      behaviorScenarios
        .filter(({ scenarios }) => scenarios.some((each) => each.fixture in elementsFixtures))
        .map(({ component }) => component.toLowerCase()),
    );
    // Or its element is written in a fixture upgraded above (a part with no scenario of its own,
    // `PART_OF`, is upgraded inside its component's).
    const written = (name: string) =>
      TAGS[name] !== undefined &&
      Object.values(elementsFixtures).some(({ html }) =>
        new RegExp(`<${TAGS[name]}[\\s>]`).test(html),
      );
    const left = listComponentsForFramework("elements")
      .map(({ name }) => name)
      .filter((name) => !covered.has(name.toLowerCase()) && !written(name));
    expect(left).toEqual([]);
  });
});
