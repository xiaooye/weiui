/*
 * Server rendering: every component renders with `svelte/server` — every behavior fixture, and a
 * showcase of the rest — and none of it (the components, Core, the binding) reaches for a browser
 * global on the way. Every component a blueprint describes is among what was rendered.
 */
import { componentSpecs } from "@weiui/core/spec";
import { type Component, createRawSnippet } from "svelte";
import { render } from "svelte/server";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { blueprints } from "../../../core/src/blueprint/index.ts";
import { Button, ButtonGroup, Checkbox, Switch } from "../index.ts";
import { svelteFixtures } from "./behavior/fixtures.ts";
import OpenOverlays from "./OpenOverlays.svelte";
import Showcase from "./Showcase.svelte";

const BROWSER_GLOBALS = [
  "window",
  "document",
  "location",
  "HTMLElement",
  "Element",
  "Node",
  "requestAnimationFrame",
  "getComputedStyle",
  "customElements",
];
const touched = new Set<string>();
let watching = false;

/** Renders on the server, and fails if the render reached for a browser global. */
function serverRender(component: Component<never>, props: Record<string, unknown> = {}): string {
  touched.clear();
  watching = true;
  try {
    return render(component as Component<Record<string, unknown>>, { props }).body;
  } finally {
    watching = false;
    expect([...touched], "browser globals read while rendering").toEqual([]);
  }
}

beforeAll(() => {
  for (const name of BROWSER_GLOBALS) {
    expect(name in globalThis, `${name} is not a global on the server`).toBe(false);
    Object.defineProperty(globalThis, name, {
      configurable: true,
      get() {
        if (watching) touched.add(name);
        return undefined;
      },
    });
  }
});

afterAll(() => {
  for (const name of BROWSER_GLOBALS) delete (globalThis as Record<string, unknown>)[name];
});

const text = (content: string) =>
  createRawSnippet(() => ({ render: () => `<span>${content}</span>` }));

/** What was rendered, by all the tests: every component must be in it. */
const rendered: string[] = [];

/**
 * Components whose own markup no server render shows: what they render appears once the page is
 * used. Their behavior fixtures render them in the browser.
 */
const shownOnlyInUse: Record<string, string> = {
  "prompt-trigger": "its list is rendered once a trigger character is typed",
};

const kebab = (name: string) => name.replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase();

describe("server rendering", () => {
  for (const [name, [load, props = {}]] of Object.entries(svelteFixtures))
    it(`renders the ${name} fixture`, async () => {
      rendered.push(serverRender((await load()).default, props));
    });

  it("renders the visual components and the parts no fixture shows", () => {
    rendered.push(serverRender(Showcase));
  });

  it("renders overlays that start open, a chosen option, an empty list", () => {
    const body = serverRender(OpenOverlays);
    rendered.push(body);
    expect(body).toMatch(/role="dialog"[^>]*aria-modal="true"/);
    expect(body).toMatch(/data-wui-component="popover" data-part="content"/);
    expect(body).toMatch(/role="option" aria-selected="true"[^>]*>(<!---->)?B/);
    expect(body).toMatch(/role="presentation"[^>]*>(<!---->)?No fruit/);
    expect(body).toMatch(
      /<input[^>]*name="letter"[^>]*value="b"|<input[^>]*value="b"[^>]*name="letter"/,
    );
  });

  it("renders a loading button, with its spinner, and a button in a group with the group's size", () => {
    expect(serverRender(Button, { loading: true, children: text("Save") })).toMatch(
      /aria-busy="true"[\s\S]*data-wui-component="spinner"/,
    );
    const group = serverRender(ButtonGroup, {
      size: "lg",
      children: createRawSnippet(() => ({ render: () => "<span></span>" })),
    });
    expect(group).toContain('role="group"');
  });

  it("renders a checkbox and a switch alone, checked", () => {
    for (const Choice of [Checkbox, Switch]) {
      const body = serverRender(Choice, { label: "On", defaultChecked: true });
      expect(body).toMatch(/<input[^>]*checked/);
    }
  });

  it("rendered every component a blueprint describes", () => {
    const all = rendered.join("\n");
    const missing = blueprints
      // A preset renders another component's part, under that component's name.
      .filter((blueprint) => !Object.values(blueprint.parts).some((part) => part.preset))
      // One that renders no element at all (TooltipProvider: only its content) shows no name.
      .filter((blueprint) =>
        Object.values(blueprint.parts).some(
          (part) =>
            part.tag !== undefined || JSON.stringify(part.render ?? []).includes('"$":"el"'),
        ),
      )
      .map(
        (blueprint) =>
          componentSpecs.find((spec) => spec.name === blueprint.controller)?.component ??
          blueprint.component ??
          kebab(blueprint.name),
      )
      .filter((component) => !(component in shownOnlyInUse))
      .filter((component) => !all.includes(`data-wui-component="${component}"`));
    expect(missing).toEqual([]);
  });
});
