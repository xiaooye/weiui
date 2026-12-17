/*
 * Server rendering: every component renders with `svelte/server`, and none of it — the
 * components, Core, the binding — reaches for a browser global on the way.
 */
import { type Component, createRawSnippet } from "svelte";
import { render } from "svelte/server";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  AspectRatio,
  Badge,
  Button,
  Card,
  Checkbox,
  Container,
  Divider,
  Grid,
  Skeleton,
  Spinner,
  Stack,
  Switch,
} from "../index.ts";
import { svelteFixtures } from "./behavior/fixtures.ts";
import OpenOverlays from "./OpenOverlays.svelte";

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

describe("server rendering", () => {
  for (const [name, [Fixture, props = {}]] of Object.entries(svelteFixtures))
    it(`renders the ${name} fixture`, () => {
      const body = serverRender(Fixture, props);
      expect(body).toContain('data-wui-component="');
    });

  it("renders overlays that start open, a chosen option, an empty list", () => {
    const body = serverRender(OpenOverlays);
    expect(body).toMatch(/role="dialog"[^>]*aria-modal="true"/);
    expect(body).toMatch(/data-wui-component="popover" data-part="content"/);
    expect(body).toMatch(/role="option" aria-selected="true"[^>]*>(<!---->)?B/);
    expect(body).toMatch(/role="presentation"[^>]*>(<!---->)?No fruit/);
    expect(body).toMatch(
      /<input[^>]*name="letter"[^>]*value="b"|<input[^>]*value="b"[^>]*name="letter"/,
    );
  });

  const visual: [string, Component<never>][] = [
    ["aspectratio", AspectRatio],
    ["badge", Badge],
    ["button", Button],
    ["card", Card],
    ["container", Container],
    ["divider", Divider],
    ["grid", Grid],
    ["skeleton", Skeleton],
    ["spinner", Spinner],
    ["stack", Stack],
  ];
  for (const [component, Visual] of visual)
    it(`renders ${component}`, () => {
      const body = serverRender(Visual, { variant: "solid", size: "sm", children: text("Hi") });
      expect(body).toContain(`data-wui-component="${component}"`);
      expect(body).toContain(`wui-${component}--solid`);
    });

  it("renders a checkbox and a switch alone, checked", () => {
    for (const Choice of [Checkbox, Switch]) {
      const body = serverRender(Choice, { label: "On", defaultChecked: true });
      expect(body).toMatch(/<input[^>]*checked/);
    }
  });
});
