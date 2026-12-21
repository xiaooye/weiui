import { readFileSync } from "node:fs";
import {
  a11y,
  createDomDriver,
  type Driver,
  type RuntimeAdapter,
} from "../../../packages/scenarios/src/index";
import type { SourceFile } from "../files.js";
import type { CheckResult, Runtime, Selector, Step } from "../types.js";

/**
 * Mounts a solution in jsdom and runs its role-based steps through the behavior scenarios'
 * driver (`@weiui/scenarios`): every query is by role and accessible name, as an assistive
 * technology or an accessibility-tree agent has it. Dev-mode diagnostics and console errors are
 * collected on the way.
 */

type Component = unknown;

interface Mounted {
  adapter: RuntimeAdapter;
}

async function reactAdapter(Component: Component): Promise<Mounted> {
  const { createElement, act } = await import("react");
  const { createRoot } = await import("react-dom/client");
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  return {
    adapter: {
      name: "react",
      async mount(_fixture, container) {
        const root = createRoot(container);
        await act(async () => {
          root.render(createElement(Component as never));
        });
        return () => act(() => root.unmount());
      },
      settle: (action) =>
        act(async () => {
          await action();
        }),
    },
  };
}

async function vueAdapter(Component: Component): Promise<Mounted> {
  const { createApp, nextTick } = await import("vue");
  return {
    adapter: {
      name: "vue",
      async mount(_fixture, container) {
        const app = createApp(Component as never);
        app.mount(container);
        await nextTick();
        return () => app.unmount();
      },
      async settle(action) {
        await action();
        await nextTick();
      },
    },
  };
}

async function svelteAdapter(Component: Component): Promise<Mounted> {
  const { mount, unmount, flushSync, tick } = await import("svelte");
  return {
    adapter: {
      name: "svelte",
      async mount(_fixture, container) {
        const instance = mount(Component as never, { target: container });
        flushSync();
        await tick();
        return () => unmount(instance);
      },
      async settle(action) {
        await action();
        flushSync();
        await tick();
      },
    },
  };
}

async function elementsAdapter(markup: string): Promise<Mounted> {
  const { defineAll } = await import("@weiui/elements");
  return {
    adapter: {
      name: "elements",
      async mount(_fixture, container) {
        defineAll();
        const view = container.ownerDocument.defaultView;
        if (!view) throw new Error("The scenario needs a DOM window");
        const parser = new view.DOMParser();
        const { body } = parser.parseFromString(markup, "text/html");
        for (const script of body.querySelectorAll("script")) script.remove();
        container.replaceChildren(...body.childNodes);
        await Promise.resolve();
        return () => {
          container.innerHTML = "";
        };
      },
      async settle(action) {
        await action();
        await Promise.resolve();
      },
    },
  };
}

const describeSelector = (sel: Selector) =>
  `${sel.role}${sel.name !== undefined ? ` "${sel.name}"` : sel.nameMatches !== undefined ? ` /${sel.nameMatches}/` : ""}`;

/**
 * The roles a step's role accepts. A task that asks for a text field is as well answered by a
 * search field: in ARIA a searchbox is a textbox, and a solution may not be failed for the more
 * specific element.
 */
const rolesFor = (role: string): string[] =>
  role === "textbox" ? ["textbox", "searchbox"] : [role];

function find(driver: Driver, sel: Selector): Element[] {
  const query: a11y.RoleQuery = {};
  if (sel.name !== undefined) query.name = sel.name;
  else if (sel.nameMatches !== undefined) query.name = new RegExp(sel.nameMatches, "i");
  return rolesFor(sel.role)
    .flatMap((role) => driver.getAllByRole(role, query))
    .filter((element) => {
      if (sel.checked !== undefined && a11y.checkedOf(element) !== sel.checked) return false;
      if (sel.expanded !== undefined && a11y.isExpanded(element) !== sel.expanded) return false;
      if (sel.selected !== undefined && a11y.isSelected(element) !== sel.selected) return false;
      if (sel.disabled !== undefined && a11y.isDisabled(element) !== sel.disabled) return false;
      if (
        sel.invalid !== undefined &&
        (element.getAttribute("aria-invalid") === "true") !== sel.invalid
      )
        return false;
      if (sel.value !== undefined) {
        const value =
          a11y.fieldValueOf(element) ?? element.textContent?.replace(/\s+/g, " ").trim();
        if (value !== sel.value) return false;
      }
      return true;
    });
}

/** Why no element matched, with what is there under the same role: the message an agent can act on. */
function missing(driver: Driver, sel: Selector): string {
  const same = driver.getAllByRole(sel.role).map((element) => `"${a11y.nameOf(element)}"`);
  return `no ${describeSelector(sel)}${sel.checked !== undefined || sel.expanded !== undefined || sel.selected !== undefined || sel.disabled !== undefined || sel.invalid !== undefined || sel.value !== undefined ? " in that state" : ""}; ${sel.role} elements: ${same.length > 0 ? same.slice(0, 8).join(", ") : "none"}`;
}

function one(driver: Driver, sel: Selector): Element {
  const found = find(driver, sel);
  if (found.length === 0) throw new Error(missing(driver, sel));
  if (found.length > 1)
    throw new Error(
      `${found.length} elements match ${describeSelector(sel)}; the name must tell them apart`,
    );
  return found[0] as Element;
}

async function runStep(
  driver: Driver,
  step: Step,
  settle: RuntimeAdapter["settle"],
): Promise<void> {
  if ("expect" in step) {
    const found = find(driver, step.expect);
    const wanted = step.expect.count;
    if (wanted === undefined ? found.length === 0 : found.length !== wanted)
      throw new Error(
        wanted === undefined
          ? missing(driver, step.expect)
          : `${found.length} of ${describeSelector(step.expect)}, wanted ${wanted}`,
      );
  } else if ("expectNone" in step) {
    if (find(driver, step.expectNone).length > 0)
      throw new Error(`${describeSelector(step.expectNone)} is there, but should not be`);
  } else if ("click" in step) await driver.click(one(driver, step.click));
  else if ("hover" in step) await driver.hover(one(driver, step.hover));
  else if ("fill" in step) {
    const target = one(driver, step.fill.target);
    await driver.click(target);
    // Typing key by key breaks on inputs that have no text selection (email, number): set the
    // value the way a browser's input does, then let the framework settle.
    if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement) {
      const prototype = Object.getPrototypeOf(target) as object;
      await settle(() => {
        Object.getOwnPropertyDescriptor(prototype, "value")?.set?.call(target, step.fill.text);
      });
      await settle(() => {
        target.dispatchEvent(new Event("input", { bubbles: true }));
        target.dispatchEvent(new Event("change", { bubbles: true }));
      });
    } else await driver.type(step.fill.text);
  } else if ("press" in step) {
    const { press, ...modifiers } = step;
    await driver.press(press, modifiers);
  } else if ("tab" in step) await driver.tab({ times: step.tab });
  else if ("type" in step) await driver.type(step.type);
  else if ("expectFocus" in step) {
    const target = one(driver, step.expectFocus);
    const active = driver.active();
    if (active !== target)
      throw new Error(
        `focus is on ${a11y.describe(active)}, not ${describeSelector(step.expectFocus)}`,
      );
  } else if ("expectText" in step) {
    if (!a11y.isTextInTree(document.body, step.expectText))
      throw new Error(`text "${step.expectText}" is not on the page`);
  } else if ("expectRootClass" in step) {
    if (!document.documentElement.classList.contains(step.expectRootClass))
      throw new Error(
        `<html> has no class "${step.expectRootClass}" (it has "${document.documentElement.className}")`,
      );
  } else if ("expectNoRootClass" in step) {
    if (document.documentElement.classList.contains(step.expectNoRootClass))
      throw new Error(`<html> has class "${step.expectNoRootClass}", but should not`);
  } else if ("expectNoText" in step) {
    if (a11y.isTextInTree(document.body, step.expectNoText))
      throw new Error(`text "${step.expectNoText}" is on the page`);
  }
}

const label = (step: Step): string => {
  const [kind] = Object.keys(step);
  const value = (step as unknown as Record<string, unknown>)[kind as string];
  const text =
    typeof value === "object" && value !== null && "role" in value
      ? describeSelector(value as Selector)
      : typeof value === "object" && value !== null && "target" in value
        ? describeSelector((value as { target: Selector }).target)
        : JSON.stringify(value);
  return `${kind} ${text}`;
};

export interface RenderOutcome {
  checks: CheckResult[];
  /** The WUI codes of the diagnostics that fired. */
  diagnostics: string[];
}

async function adapterFor(
  runtime: Runtime,
  entry: SourceFile,
  module: Record<string, unknown>,
): Promise<Mounted> {
  if (runtime === "elements") return elementsAdapter(readFileSync(entry.abs, "utf8"));
  const component = module.default ?? module.App;
  if (component === undefined)
    throw new Error(`${entry.path} has no default export (or App) to mount`);
  if (runtime === "react") return reactAdapter(component);
  if (runtime === "vue") return vueAdapter(component);
  return svelteAdapter(component);
}

export interface RenderOptions {
  runtime: Runtime;
  entry: SourceFile;
  steps: readonly Step[];
  checkDiagnostics: boolean;
  /** Called before mounting: forget which diagnostics were reported, so each task sees its own. */
  reset?: () => void;
}

/** Mounts the entry, runs the steps, reports the `scenario` and `diagnostics` checks. */
export async function renderAndRun(options: RenderOptions): Promise<RenderOutcome> {
  const messages: string[] = [];
  const original = { warn: console.warn, error: console.error };
  const record = (...args: unknown[]) => messages.push(args.map(String).join(" "));
  const onError = (event: ErrorEvent) => messages.push(`uncaught: ${event.message}`);
  const checks: CheckResult[] = [];
  let driver: Driver | undefined;
  options.reset?.();
  document.documentElement.className = "";
  console.warn = record;
  console.error = record;
  window.addEventListener("error", onError);
  let failure: string | undefined;
  try {
    const module = (
      options.runtime === "elements" ? {} : await import(/* @vite-ignore */ options.entry.abs)
    ) as Record<string, unknown>;
    const { adapter } = await adapterFor(options.runtime, options.entry, module);
    driver = createDomDriver(adapter);
    await driver.mount("App");
    let index = 0;
    for (const step of options.steps) {
      index++;
      try {
        await runStep(driver, step, adapter.settle);
      } catch (error) {
        failure = `step ${index} (${label(step)}): ${(error as Error).message}`;
        break;
      }
    }
  } catch (error) {
    failure = `could not mount ${options.entry.path}: ${(error as Error).message}`;
  } finally {
    await driver?.cleanup().catch(() => undefined);
    console.warn = original.warn;
    console.error = original.error;
    window.removeEventListener("error", onError);
  }
  const codes = [
    ...new Set(
      messages.flatMap((message) =>
        [...message.matchAll(/\[WeiUI (WUI\d+)\]/g)].map((m) => m[1] as string),
      ),
    ),
  ];
  const others = messages.filter((message) => !/\[WeiUI WUI\d+\]/.test(message));
  checks.push({
    id: "scenario",
    pass: failure === undefined,
    weight: 3,
    detail: failure ?? `${options.steps.length} steps ok`,
  });
  if (options.checkDiagnostics)
    checks.push({
      id: "diagnostics",
      pass: codes.length === 0 && others.length === 0,
      weight: 2,
      detail:
        codes.length === 0 && others.length === 0
          ? "none fired"
          : [
              ...codes.map((code) => `${code} fired`),
              ...others.slice(0, 2).map((m) => m.slice(0, 120)),
            ].join("; "),
    });
  return { checks, diagnostics: codes };
}
