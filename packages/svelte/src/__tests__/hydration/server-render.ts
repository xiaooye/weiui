/*
 * The server's half of the hydration test (F-4), as Vitest's `globalSetup` of the `dom` project: in
 * the main process — plain Node, no test DOM, so no browser global to reach for — the project's own
 * Vite loads every behavior fixture compiled for the server (the config's plugin compiles for the
 * server in an SSR load) and renders it with `svelte/server`. The HTML of each, or the error its
 * render threw, with what it said on the console, is handed to the tests
 * (`inject("svelteServerRender")`), which hydrate it.
 */
import { fileURLToPath } from "node:url";
import type { TestProject } from "vitest/node";

/**
 * What the server sent for a fixture — its body, or what its render threw — and what the render
 * said on the console (`console.warn`, `console.error`).
 */
export type ServerRender = ({ html: string } | { error: string }) & { said: string[] };

declare module "vitest" {
  export interface ProvidedContext {
    svelteServerRender: Record<string, ServerRender>;
  }
}

/** What a browser has and a server does not: none may be here while the fixtures render. */
const BROWSER_GLOBALS = [
  "window",
  "self",
  "document",
  "location",
  "history",
  "HTMLElement",
  "Element",
  "Node",
  "requestAnimationFrame",
  "getComputedStyle",
  "matchMedia",
  "customElements",
  "ResizeObserver",
  "MutationObserver",
  "IntersectionObserver",
];
// Not `navigator` or `localStorage`: Node has its own of each.

type Fixtures = Record<string, [() => Promise<{ default: unknown }>, Record<string, unknown>?]>;

export default async function setup(project: TestProject): Promise<void> {
  const present = BROWSER_GLOBALS.filter((name) => name in globalThis);
  if (present.length > 0)
    throw new Error(`the server render would see browser globals: ${present.join(", ")}`);
  const fixtures = fileURLToPath(new URL("../behavior/fixtures.ts", import.meta.url));
  const { svelteFixtures } = (await project.vite.ssrLoadModule(fixtures)) as {
    svelteFixtures: Fixtures;
  };
  const { render } = (await project.vite.ssrLoadModule("svelte/server")) as {
    render: (component: unknown, options: { props: Record<string, unknown> }) => { body: string };
  };
  const rendered: Record<string, ServerRender> = {};
  const { warn, error: print } = console;
  for (const [name, [loadFixture, props = {}]] of Object.entries(svelteFixtures)) {
    const said: string[] = [];
    const hear = (...args: unknown[]) => said.push(args.map(String).join(" ").slice(0, 300));
    try {
      const Fixture = (await loadFixture()).default;
      console.warn = console.error = hear;
      rendered[name] = { html: render(Fixture, { props }).body, said };
    } catch (error) {
      rendered[name] = { error: String(error instanceof Error ? error.stack : error), said };
    } finally {
      console.warn = warn;
      console.error = print;
    }
  }
  project.provide("svelteServerRender", rendered);
}
