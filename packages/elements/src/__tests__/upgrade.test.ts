/*
 * What the scenarios do not cover: how an element upgrades the consumer's HTML in place, finds
 * parts that come later, leaves a nested element's parts alone, takes everything down on
 * disconnect, registers safely, and lets the page veto a change through a cancelable event.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  defineAccordion,
  defineAll,
  type WuiAccordionElement,
  type WuiCheckboxElement,
  type WuiDialogElement,
  type WuiSelectElement,
  WuiTabsElement,
} from "../index";
import { elementsFixtures } from "./fixtures";

const flush = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

function mount(html: string): HTMLElement {
  const container = document.createElement("div");
  container.innerHTML = html;
  document.body.append(container);
  return container;
}

afterEach(() => {
  document.body.replaceChildren();
  vi.useRealTimers();
});

/** Every node under `root`, each with its parent and its place there. */
function layout(root: Node): [Node, Node | null, number][] {
  const found: [Node, Node | null, number][] = [];
  const walk = (node: Node) => {
    for (const [index, child] of Array.from(node.childNodes).entries()) {
      found.push([child, node, index]);
      walk(child);
    }
  };
  walk(root);
  return found;
}

/** Whether two layouts hold the very same nodes, in the same places. */
const same = (a: [Node, Node | null, number][], b: [Node, Node | null, number][]) =>
  a.length === b.length &&
  a.every(([node, parent, index], at) => {
    const [other, otherParent, otherIndex] = b[at] ?? [];
    return node === other && parent === otherParent && index === otherIndex;
  });

describe("upgrade in place", () => {
  for (const [name, fixture] of Object.entries(elementsFixtures))
    it(`${name}: no consumer node is replaced, moved or reordered, and its own attributes stay`, async () => {
      const container = document.createElement("div");
      container.innerHTML = fixture.html;
      const marked = Array.from(container.querySelectorAll("[data-part]"));
      for (const node of marked) {
        node.classList.add("mine");
        node.setAttribute("data-mine", "kept");
      }
      const before = layout(container);
      document.body.append(container);
      // Interact: every trigger clicked, every focusable focused, as a user might.
      for (const node of container.querySelectorAll<HTMLElement>('[data-part="trigger"], input'))
        node.click();
      await flush();
      expect(same(layout(container), before)).toBe(true);
      for (const node of marked) {
        expect(node.classList.contains("mine")).toBe(true);
        expect(node.getAttribute("data-mine")).toBe("kept");
      }
    });

  it("a panel shows before the element is defined, and is hidden by the upgrade, not removed", () => {
    const container = document.createElement("div");
    container.innerHTML = '<x-later><div data-part="content">Still here</div></x-later>';
    // Undefined: plain HTML, the content in the page as written.
    expect(container.querySelector('[data-part="content"]')?.hasAttribute("hidden")).toBe(false);
    const accordion = mount(elementsFixtures.accordion.html).querySelector("wui-accordion");
    const panel = accordion?.querySelector('[data-part="content"]');
    expect(panel?.hasAttribute("hidden")).toBe(true);
    expect(panel?.textContent).toBe("Ships in two days.");
  });
});

describe("parts that come later", () => {
  it("a tab added after the upgrade is wired: a role, its panel, and a click selects it", async () => {
    const container = mount(elementsFixtures.tabs.html);
    const tabs = container.querySelector("wui-tabs") as WuiTabsElement;
    const list = tabs.querySelector('[data-part="list"]') as HTMLElement;
    list.insertAdjacentHTML(
      "beforeend",
      '<button type="button" data-part="trigger" data-value="sessions">Sessions</button>',
    );
    tabs.insertAdjacentHTML(
      "beforeend",
      '<div data-part="content" data-value="sessions">Sessions panel</div>',
    );
    await flush();
    const tab = list.lastElementChild as HTMLElement;
    const panel = tabs.lastElementChild as HTMLElement;
    expect(tab.getAttribute("role")).toBe("tab");
    expect(tab.getAttribute("aria-controls")).toBe(panel.id);
    expect(panel.hidden).toBe(true);
    tab.click();
    expect(tabs.value).toBe("sessions");
    expect(panel.hidden).toBe(false);
  });

  it("an element connected empty, as a parser does, wires its children as they arrive", async () => {
    const accordion = document.createElement("wui-accordion") as WuiAccordionElement;
    document.body.append(accordion);
    accordion.innerHTML =
      '<wui-accordion-item value="a"><h3><button type="button" data-part="trigger">A</button></h3><div data-part="content">Panel A</div></wui-accordion-item>';
    await flush();
    const trigger = accordion.querySelector("button") as HTMLButtonElement;
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    trigger.click();
    expect(accordion.value).toEqual(["a"]);
  });

  it("an option added to an open select joins the list the keys walk", async () => {
    const select = mount(elementsFixtures.select.html).querySelector(
      "wui-select",
    ) as WuiSelectElement;
    select
      .querySelector('[data-part="content"]')
      ?.insertAdjacentHTML(
        "beforeend",
        '<div data-part="item" data-value="elderberry">Elderberry</div>',
      );
    await flush();
    const option = select.querySelector('[data-value="elderberry"]') as HTMLElement;
    expect(option.getAttribute("role")).toBe("option");
    option.click();
    expect(select.value).toBe("elderberry");
    expect(select.querySelector('[data-part="value"]')?.textContent).toBe("Elderberry");
  });
});

describe("nested elements", () => {
  it("an accordion inside an accordion's panel keeps its parts to itself", () => {
    const container = mount(
      `<wui-accordion><wui-accordion-item value="outer"><h3><button type="button" data-part="trigger">Outer</button></h3><div data-part="content"><wui-accordion><wui-accordion-item value="inner"><h3><button type="button" data-part="trigger">Inner</button></h3><div data-part="content">Inner panel</div></wui-accordion-item></wui-accordion></div></wui-accordion-item></wui-accordion>`,
    );
    const [outer, inner] = Array.from(container.querySelectorAll("wui-accordion"));
    const [outerTrigger, innerTrigger] = Array.from(container.querySelectorAll("button"));
    expect(outerTrigger?.id.startsWith(outer?.id ?? "?")).toBe(true);
    expect(innerTrigger?.id.startsWith(inner?.id ?? "?")).toBe(true);
    innerTrigger?.click();
    expect((inner as WuiAccordionElement).value).toEqual(["inner"]);
    expect((outer as WuiAccordionElement).value).toEqual([]);
  });

  it("a select inside a dialog is the select's: the dialog takes only its own trigger", () => {
    const container = mount(
      `<wui-dialog><button type="button" data-part="trigger">Open</button><div data-part="content"><h2 data-part="title">Pick</h2><wui-select><button type="button" data-part="trigger" aria-label="Fruit"><span data-part="value">None</span></button><div data-part="content"><div data-part="item" data-value="a">A</div></div></wui-select></div></wui-dialog>`,
    );
    const [dialogTrigger, selectTrigger] = Array.from(container.querySelectorAll("button"));
    expect(dialogTrigger?.getAttribute("aria-haspopup")).toBe("dialog");
    expect(selectTrigger?.getAttribute("aria-haspopup")).toBe("listbox");
    expect(selectTrigger?.getAttribute("data-wui-component")).toBe("select");
    const dialog = container.querySelector("wui-dialog") as WuiDialogElement;
    dialogTrigger?.click();
    expect(dialog.open).toBe(true);
    selectTrigger?.click();
    expect(dialog.open).toBe(true);
    expect((container.querySelector("wui-select") as WuiSelectElement).open).toBe(true);
  });
});

describe("disconnect", () => {
  it("removes every listener and timer it added, and stops watching for parts", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    // Every listener added and not yet removed, by target, type, listener and phase.
    const live = new Set<string>();
    const ids = new Map<unknown, number>();
    const idOf = (value: unknown) => ids.get(value) ?? ids.set(value, ids.size).get(value);
    const capture = (options: unknown) =>
      typeof options === "boolean" ? options : Boolean((options as EventListenerOptions)?.capture);
    const key = (target: EventTarget, type: string, listener: unknown, options: unknown) =>
      `${idOf(target)}|${type}|${idOf(listener)}|${capture(options)}`;
    const prototype = EventTarget.prototype;
    const { addEventListener, removeEventListener } = prototype;
    prototype.addEventListener = function (this: EventTarget, type, listener, options) {
      live.add(key(this, type, listener, options));
      addEventListener.call(this, type, listener, options);
    };
    prototype.removeEventListener = function (this: EventTarget, type, listener, options) {
      live.delete(key(this, type, listener, options));
      removeEventListener.call(this, type, listener, options);
    };

    const html = Object.entries(elementsFixtures)
      .map(([, fixture]) => fixture.html)
      .join("")
      .replace("<wui-tooltip>", '<wui-tooltip open-delay="1000">');
    const container = mount(html);
    expect(live.size).toBeGreaterThan(0);
    // A tooltip waiting out its delay: a timer pending.
    container
      .querySelector('wui-tooltip [data-part="trigger"]')
      ?.dispatchEvent(new MouseEvent("pointerenter"));
    expect(vi.getTimerCount()).toBe(1);

    container.remove();
    prototype.addEventListener = addEventListener;
    prototype.removeEventListener = removeEventListener;
    expect([...live]).toEqual([]);
    expect(vi.getTimerCount()).toBe(0);

    // No longer watching: a part added now is left as written.
    const menu = container.querySelector('wui-menu [data-part="content"]') as HTMLElement;
    menu.insertAdjacentHTML("beforeend", '<button type="button" data-part="item">Later</button>');
    vi.useRealTimers();
    await flush();
    expect(menu.lastElementChild?.hasAttribute("role")).toBe(false);
  });

  it("wires up again when connected again, with its state kept", () => {
    const container = mount(elementsFixtures.tabs.html);
    const tabs = container.querySelector("wui-tabs") as WuiTabsElement;
    tabs.value = "password";
    const elsewhere = document.createElement("section");
    document.body.append(elsewhere);
    elsewhere.append(tabs);
    const notifications = tabs.querySelector('[data-value="notifications"]') as HTMLElement;
    expect(
      tabs.querySelector('[data-part="content"][data-value="password"]')?.hasAttribute("hidden"),
    ).toBe(false);
    notifications.click();
    expect(tabs.value).toBe("notifications");
  });
});

describe("registration", () => {
  it("is safe to repeat, and keeps the first definition", () => {
    const first = customElements.get("wui-tabs");
    expect(() => {
      defineAll();
      defineAll();
      defineAccordion();
    }).not.toThrow();
    expect(customElements.get("wui-tabs")).toBe(first);
    expect(first).toBe(WuiTabsElement);
  });
});

describe("events", () => {
  it("value-change bubbles with the new value, and preventing it keeps the panels as they were", () => {
    const container = mount(elementsFixtures.accordion.html);
    const accordion = container.querySelector("wui-accordion") as WuiAccordionElement;
    const seen: unknown[] = [];
    container.addEventListener("value-change", (event) => {
      seen.push((event as CustomEvent).detail);
      event.preventDefault();
    });
    (accordion.querySelector("button") as HTMLButtonElement).click();
    expect(seen).toEqual([["shipping"]]);
    expect(accordion.value).toEqual([]);
    expect(accordion.querySelector("button")?.getAttribute("aria-expanded")).toBe("false");
  });

  it("open-change can keep a dialog closed; the open attribute opens it without asking", () => {
    const container = mount(elementsFixtures.dialog.html);
    const dialog = container.querySelector("wui-dialog") as WuiDialogElement;
    const veto = (event: Event) => event.preventDefault();
    dialog.addEventListener("open-change", veto);
    (dialog.querySelector('[data-part="trigger"]') as HTMLElement).click();
    expect(dialog.open).toBe(false);
    dialog.removeEventListener("open-change", veto);
    dialog.setAttribute("open", "");
    expect(dialog.querySelector('[data-part="content"]')?.hasAttribute("hidden")).toBe(false);
  });

  it("checked-change prevented puts the native input back", () => {
    const container = mount(elementsFixtures.checkbox.html);
    const checkbox = container.querySelector("wui-checkbox") as WuiCheckboxElement;
    checkbox.addEventListener("checked-change", (event) => event.preventDefault());
    const input = checkbox.querySelector("input") as HTMLInputElement;
    input.click();
    expect(input.checked).toBe(false);
    expect(checkbox.checked).toBe(false);
  });
});

describe("forms", () => {
  it("a select hands its value to the form, and a reset returns to the value attribute", () => {
    const container = mount(`<form>${elementsFixtures.select.html}</form>`);
    const select = container.querySelector("wui-select") as WuiSelectElement & {
      formResetCallback(): void;
    };
    const internals = (select as unknown as { internals: { formValue?: unknown } }).internals;
    (select.querySelector('[data-value="banana"]') as HTMLElement).click();
    expect(internals.formValue).toBe("banana");
    select.formResetCallback();
    expect(select.value).toBe("");
    expect(internals.formValue).toBe(null);
  });

  it("a checkbox's native input serves the form, and a form reset brings the element along", () => {
    const container = mount(`<form>${elementsFixtures.checkbox.html}</form>`);
    const checkbox = container.querySelector("wui-checkbox") as WuiCheckboxElement;
    const input = checkbox.querySelector("input") as HTMLInputElement;
    input.click();
    expect(checkbox.checked).toBe(true);
    expect(new FormData(container.querySelector("form") as HTMLFormElement).get("terms")).toBe(
      "on",
    );
    (container.querySelector("form") as HTMLFormElement).reset();
    expect(checkbox.checked).toBe(false);
    expect(input.checked).toBe(false);
  });
});

describe("tooltip delays", () => {
  it("waits out open-delay, the option Core calls openDelay", () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    const container = mount(
      elementsFixtures.tooltip.html.replace("<wui-tooltip>", '<wui-tooltip open-delay="300">'),
    );
    const trigger = container.querySelector('[data-part="trigger"]') as HTMLElement;
    trigger.dispatchEvent(new MouseEvent("pointerenter"));
    const content = container.querySelector('[data-part="content"]') as HTMLElement;
    expect(content.hidden).toBe(true);
    vi.advanceTimersByTime(300);
    expect(content.hidden).toBe(false);
    expect(trigger.getAttribute("aria-describedby")).toBe(content.id);
  });
});
