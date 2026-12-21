/*
 * What the scenarios do not cover: how the generic element upgrades the consumer's HTML in place,
 * finds parts that come later, leaves a nested element's parts alone, takes everything down on
 * disconnect, registers safely, and lets the page veto a change through a cancelable event. The
 * first three run for every family the generator emits, from its fixture, in the family's own file
 * (`run.ts`); here, the cases beyond one family's fixture.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import type { WuiPromptInputElement } from "../ai/index";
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
import { familyFixture, flush, inSomeFixture, mount, TAGS } from "./run";

afterEach(() => {
  document.body.replaceChildren();
  vi.useRealTimers();
});

describe("upgrade tests: wiring", () => {
  it("every family has a fixture to upgrade", () => {
    expect(Object.values(TAGS).filter((tag) => !inSomeFixture(tag))).toEqual([]);
    // Each is also upgraded on its own (connected empty, nested), but for a family whose content
    // is another family's parts: exactly these.
    expect(Object.values(TAGS).filter((tag) => familyFixture(tag) === undefined)).toEqual([
      "wui-sidebar-sub-menu",
    ]);
  });
});

describe("slots around a part's own element", () => {
  // The blueprint's group (`input.ts`) is the element itself, as React, Vue and Svelte render
  // `div.wui-input-group > [span.__prefix, input.wui-input, span.__suffix]`: with the `<input>` the
  // markup prints, and without it.
  it.each([
    ["with the consumer's input", '<input aria-label="Price">'],
    ["with the input the element makes", ""],
  ])("an input's prefix and suffix go in its group, around the input (%s)", async (_, control) => {
    const host = mount(
      `<wui-input><span slot="prefix">$</span>${control}<span slot="suffix">USD</span></wui-input>`,
    ).querySelector("wui-input") as HTMLElement;
    await flush();
    expect(host.classList.contains("wui-input-group"), host.outerHTML).toBe(true);
    const order = Array.from(host.children).map((child) => `${child.localName}.${child.className}`);
    expect(order, host.outerHTML).toEqual([
      "span.wui-input-group__prefix",
      "input.wui-input wui-input--with-addons",
      "span.wui-input-group__suffix",
    ]);
    expect(host.querySelector(".wui-input-group__prefix")?.textContent).toBe("$");
    expect(host.querySelector(".wui-input-group__suffix")?.textContent).toBe("USD");
  });
});

describe("upgrade in place", () => {
  it("a panel shows before the element is defined, and is hidden by the upgrade, not removed", () => {
    const container = document.createElement("div");
    container.innerHTML = '<x-later><div data-part="content">Still here</div></x-later>';
    // Undefined: plain HTML, the content in the page as written.
    expect(container.querySelector('[data-part="content"]')?.hasAttribute("hidden")).toBe(false);
    const accordion = mount(elementsFixtures.accordion.html).querySelector("wui-accordion");
    const panel = accordion?.querySelector('[data-part="content"]');
    expect(panel?.getAttribute("data-state")).toBe("closed");
    expect(panel?.hasAttribute("inert")).toBe(true);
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
      '<div data-part="item" data-value="a"><h3><button type="button" data-part="trigger">A</button></h3><div data-part="content">Panel A</div></div>';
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

describe("an element the plan names, where the consumer's content stands in for it", () => {
  // A chip's label is its text: where the consumer wrote the text in the chip itself, the label is
  // that text, not the chip with the remove button the element made beside it ("Remove Design×").
  it.each([
    ["a chip", "<wui-chip>Design</wui-chip>", false],
    ["a pressable chip", '<wui-chip><button type="button">Design</button></wui-chip>', true],
  ])("%s's remove button is named by its label alone", async (_, html, pressable) => {
    const chip = mount(html).querySelector("wui-chip") as HTMLElement;
    chip.addEventListener("remove", () => {});
    if (pressable) chip.addEventListener("click", () => {});
    await flush();
    expect(chip.querySelector(".wui-chip__remove")?.getAttribute("aria-label")).toBe(
      "Remove Design",
    );
  });
});

describe("what a part asks, gives and says", () => {
  const press = (target: Element, key: string) =>
    target.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));

  it("a dialog asks the page before Escape closes it: `escape-key-down`, refused by preventDefault", async () => {
    const dialog = mount(elementsFixtures.dialog.html).querySelector(
      "wui-dialog",
    ) as WuiDialogElement;
    dialog.open = true;
    await flush();
    const content = dialog.querySelector('[data-part="content"]') as HTMLElement;
    const asked: unknown[] = [];
    const refuse = (event: Event) => {
      asked.push((event as CustomEvent).detail);
      event.preventDefault();
    };
    dialog.addEventListener("escape-key-down", refuse);
    press(content, "Escape");
    expect(asked[0]).toBeInstanceOf(KeyboardEvent);
    expect(dialog.open).toBe(true);
    dialog.removeEventListener("escape-key-down", refuse);
    press(content, "Escape");
    expect(dialog.open).toBe(false);
  });

  it("a menu's radio item selects with its value; a group is named by the label inside it", async () => {
    const menu = mount(
      '<wui-menu open><button data-part="trigger" type="button">View</button><div data-part="content"><div data-part="group"><div data-part="label">Sort</div><div data-part="radio-item" data-value="name">Name</div><div data-part="radio-item" data-value="date">Date</div></div></div></wui-menu>',
    ).querySelector("wui-menu") as HTMLElement;
    await flush();
    const group = menu.querySelector('[data-part="group"]') as HTMLElement;
    const label = menu.querySelector('[data-part="label"]') as HTMLElement;
    expect(label.id).not.toBe("");
    expect(group.getAttribute("aria-labelledby")).toBe(label.id);
    const selected: unknown[] = [];
    menu.addEventListener("select", (event) => selected.push((event as CustomEvent).detail));
    (menu.querySelector('[data-value="date"]') as HTMLElement).click();
    expect(selected).toEqual(["date"]);
  });

  it("an alert's icon given as nothing (an empty `slot=icon` element) takes its place away", async () => {
    const [alert, bare] = Array.from(
      mount(
        '<wui-alert><span slot="icon"></span>Saved</wui-alert><wui-alert>Saved</wui-alert>',
      ).querySelectorAll("wui-alert"),
    );
    await flush();
    expect(alert?.querySelector(".wui-alert__icon")).toBeNull();
    expect(bare?.querySelector(".wui-alert__icon")).not.toBeNull();
  });

  it("an empty submit button shows the send icon, and the stop icon while a response streams", async () => {
    const input = mount(
      '<wui-prompt-input><form><textarea data-part="textarea"></textarea><div data-part="toolbar"><button data-part="submit"></button></div></form></wui-prompt-input>',
    ).querySelector("wui-prompt-input") as WuiPromptInputElement;
    input.onSubmit = () => {};
    await flush();
    const submit = input.querySelector('[data-part="submit"]');
    expect(submit?.querySelector("svg path")?.getAttribute("d")).toBe("M12 19V5");
    input.streaming = true;
    await flush();
    expect(submit?.querySelector("svg path")).toBeNull();
    expect(submit?.querySelector("svg rect")).not.toBeNull();
  });

  it("a prompt written as markup alone, with no onSubmit, is made and sends as a form does", async () => {
    const input = mount(
      '<wui-prompt-input><form><textarea data-part="textarea"></textarea><div data-part="toolbar"><button data-part="submit"></button></div></form></wui-prompt-input>',
    ).querySelector("wui-prompt-input") as WuiPromptInputElement;
    // Typed as the element declares it: it may go without one.
    input.onSubmit = undefined;
    await flush();
    const textarea = input.querySelector("textarea") as HTMLTextAreaElement;
    const submit = input.querySelector('[data-part="submit"]') as HTMLButtonElement;
    expect(textarea.getAttribute("aria-label")).toBe("Message");
    expect(submit.getAttribute("aria-label")).toBe("Send message");
    expect(submit.querySelector("svg path")?.getAttribute("d")).toBe("M12 19V5");
    const submitted = vi.fn();
    input.addEventListener("submit", submitted);
    const type = async (text: string) => {
      textarea.value = text;
      textarea.dispatchEvent(new Event("input", { bubbles: true }));
      await flush();
    };
    await type("Hello");
    submit.click();
    await flush();
    expect(submitted).toHaveBeenCalledTimes(1);
    expect(submitted.mock.calls[0]?.[0].defaultPrevented).toBe(true);
    expect(textarea.value).toBe("");
    await type("Again");
    textarea.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    await flush();
    expect(textarea.value).toBe("");
  });

  /** A prompt of markup alone, and how a person types into it. */
  const markupPrompt = () => {
    const input = mount(
      '<wui-prompt-input><form><textarea data-part="textarea"></textarea><div data-part="toolbar"><button data-part="submit"></button></div></form></wui-prompt-input>',
    ).querySelector("wui-prompt-input") as WuiPromptInputElement;
    const textarea = input.querySelector("textarea") as HTMLTextAreaElement;
    const submit = input.querySelector('[data-part="submit"]') as HTMLButtonElement;
    const type = async (text: string) => {
      textarea.value = text;
      textarea.dispatchEvent(new Event("input", { bubbles: true }));
      await flush();
    };
    const enter = async () => {
      textarea.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
      await flush();
    };
    return { input, textarea, submit, type, enter };
  };

  it("a prompt of markup alone tells its listener each send as prompt-submit, once, by Send and by Enter", async () => {
    const { input, textarea, submit, type, enter } = markupPrompt();
    await flush();
    const sent: { value: string; attachments: unknown; text: string }[] = [];
    // On the page, not the element: the event bubbles.
    const listener = (event: Event) => {
      const { value, attachments } = (event as CustomEvent).detail;
      // What the textarea holds as it is dispatched: the text, not yet emptied.
      sent.push({ value, attachments, text: textarea.value });
    };
    document.addEventListener("prompt-submit", listener);
    try {
      await type("Hello");
      submit.click();
      await flush();
      expect(sent).toEqual([{ value: "Hello", attachments: [], text: "Hello" }]);
      expect(textarea.value).toBe("");
      await type("Again");
      await enter();
      expect(sent.map((each) => each.value)).toEqual(["Hello", "Again"]);
      expect(textarea.value).toBe("");
      // Nothing to send: nothing told.
      await type("   ");
      await enter();
      expect(sent).toHaveLength(2);
    } finally {
      document.removeEventListener("prompt-submit", listener);
    }
    expect(input.onSubmit).toBeUndefined();
  });

  it("a prompt given onSubmit calls it and tells prompt-submit too; the callback's answer still counts", async () => {
    const { input, textarea, submit, type, enter } = markupPrompt();
    const order: string[] = [];
    let answer: unknown;
    input.onSubmit = (value) => {
      order.push(`callback ${value}`);
      return answer;
    };
    input.addEventListener("prompt-submit", (event) =>
      order.push(`event ${(event as CustomEvent<{ value: string }>).detail.value}`),
    );
    await flush();
    await type("Hello");
    await enter();
    expect(order).toEqual(["event Hello", "callback Hello"]);
    expect(textarea.value).toBe("");
    // A veto keeps the text, as without the event.
    answer = false;
    await type("Kept");
    submit.click();
    await flush();
    expect(order.slice(2)).toEqual(["event Kept", "callback Kept"]);
    expect(textarea.value).toBe("Kept");
    // A promise is waited on: one that resolves to false brings the text back.
    answer = Promise.resolve(false);
    await enter();
    expect(order.slice(4)).toEqual(["event Kept", "callback Kept"]);
    await flush();
    expect(textarea.value).toBe("Kept");
  });
});

describe("nested elements", () => {
  it("an accordion inside an accordion's panel keeps its parts to itself", () => {
    const container = mount(
      `<wui-accordion><div data-part="item" data-value="outer"><h3><button type="button" data-part="trigger">Outer</button></h3><div data-part="content"><wui-accordion><div data-part="item" data-value="inner"><h3><button type="button" data-part="trigger">Inner</button></h3><div data-part="content">Inner panel</div></div></wui-accordion></div></div></wui-accordion>`,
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
    expect(selectTrigger?.getAttribute("aria-expanded")).toBe("true");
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
    /*
     * What is open at first (a dialog, a popover, a menu) takes focus as it mounts, and each focus
     * moves jsdom's own Selection, which then fires `selectionchange` from a `setTimeout(0)` of
     * its own (`Selection-impl.js`, `_associateRange`): the test page's, never cleared, and no
     * element's. Those are counted by where they come from and left out of the count below; every
     * fixture still mounts as written (open ones open), and every other timer still counts.
     */
    let fromSelection = 0;
    const pageTimeout = globalThis.setTimeout;
    globalThis.setTimeout = ((...args: Parameters<typeof setTimeout>) => {
      if (new Error().stack?.includes("Selection-impl")) fromSelection++;
      return pageTimeout(...args);
    }) as typeof setTimeout;
    const container = mount(html);
    expect(live.size).toBeGreaterThan(0);
    // A tooltip waiting out its delay: a timer pending.
    const running = vi.getTimerCount();
    container
      .querySelector('wui-tooltip [data-part="trigger"]')
      ?.dispatchEvent(new MouseEvent("pointerenter"));
    expect(vi.getTimerCount()).toBe(running + 1);

    container.remove();
    globalThis.setTimeout = pageTimeout;
    prototype.addEventListener = addEventListener;
    prototype.removeEventListener = removeEventListener;
    expect([...live]).toEqual([]);
    expect(fromSelection).toBeGreaterThan(0);
    expect(vi.getTimerCount()).toBe(fromSelection);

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
    // As the hidden input Core renders for it in the other runtimes: the name, with no value.
    expect(internals.formValue).toBe("");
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

describe("a tooltip provider", () => {
  it("gives its tooltips its open delay, and once one has shown the next opens at once", () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "Date"] });
    try {
      const container = mount(elementsFixtures["tooltip-provider"].html);
      const [bold, italic] = container.querySelectorAll<HTMLElement>('[data-part="trigger"]');
      const shown = () =>
        Array.from(container.querySelectorAll<HTMLElement>('[data-part="content"]'))
          .filter((content) => !content.hidden)
          .map((content) => content.textContent);
      bold?.dispatchEvent(new MouseEvent("pointerenter"));
      vi.advanceTimersByTime(400);
      expect(shown()).toEqual([]);
      vi.advanceTimersByTime(100);
      expect(shown()).toEqual(["Bold text"]);
      bold?.dispatchEvent(new MouseEvent("pointerleave"));
      italic?.dispatchEvent(new MouseEvent("pointerenter"));
      vi.advanceTimersByTime(0);
      expect(shown()).toEqual(["Italic text"]);
    } finally {
      vi.useRealTimers();
    }
  });
});

describe("the open model (Select, Menu, Tooltip)", () => {
  for (const name of ["select", "menu", "tooltip"] as const)
    it(`wui-${name}: \`open\` opens it without an event; a user's change is a cancelable \`open-change\``, async () => {
      const host = mount(elementsFixtures[name].html).querySelector(
        `wui-${name}`,
      ) as HTMLElement & {
        open: boolean;
      };
      await flush();
      const heard: boolean[] = [];
      host.addEventListener("open-change", (event) => heard.push((event as CustomEvent).detail));
      host.open = true;
      await flush();
      expect(host.open).toBe(true);
      expect(heard).toEqual([]);
      host.open = false;
      await flush();
      expect(host.open).toBe(false);
      // A user opening it asks first; refused, it stays closed.
      host.addEventListener("open-change", (event) => event.preventDefault());
      const trigger = host.querySelector('[data-part="trigger"]') as HTMLElement;
      trigger.dispatchEvent(new MouseEvent("click", { bubbles: true }));
      trigger.dispatchEvent(new FocusEvent("focus"));
      trigger.dispatchEvent(new MouseEvent("pointerenter", { bubbles: true }));
      await new Promise((resolve) => setTimeout(resolve, 900));
      expect(host.open).toBe(false);
    });

  it("wui-menu: the `open` attribute is where it starts", async () => {
    const html = elementsFixtures.menu.html.replace("<wui-menu", "<wui-menu open");
    const host = mount(html).querySelector("wui-menu") as HTMLElement & { open: boolean };
    await flush();
    expect(host.open).toBe(true);
  });
});
