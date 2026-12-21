import { flushSync, mount, unmount } from "svelte";
import { afterEach, describe, expect, it, vi } from "vitest";
import { partProps } from "../binding/core.svelte.ts";
import Bindings from "./Bindings.svelte";

describe("partProps", () => {
  it("puts the consumer's attributes over Core's, except one left undefined", () => {
    const props = partProps(
      { attributes: { role: "tab", "aria-selected": true, id: "core" } },
      { role: "button", id: undefined, title: "own" },
    );
    expect(props).toEqual({ role: "button", "aria-selected": true, id: "core", title: "own" });
  });

  it("runs the consumer's handler first, and Core's unless it prevented the default", () => {
    const calls: string[] = [];
    const core = vi.fn(() => calls.push("core"));
    const props = partProps(
      { listeners: { click: core } },
      {
        onclick: (event: Event) => {
          calls.push("own");
          if ((event as MouseEvent).shiftKey) event.preventDefault();
        },
      },
    );
    const click = props.onclick as (event: Event) => void;
    click(new MouseEvent("click", { cancelable: true }));
    click(new MouseEvent("click", { cancelable: true, shiftKey: true }));
    expect(calls).toEqual(["own", "core", "own"]);
  });

  it("writes Core's style after the consumer's, so its declarations win", () => {
    const props = partProps(
      { style: { "inset-inline-start": "4px", top: undefined } },
      {
        style: "color: red; inset-inline-start: 0",
      },
    );
    expect(props.style).toBe("color: red; inset-inline-start: 0; inset-inline-start: 4px");
  });
});

describe("owner-held state", () => {
  let target: HTMLElement;
  let app: ReturnType<typeof mount> | undefined;
  afterEach(() => {
    if (app) unmount(app);
    target.remove();
  });

  // An open dialog's content is moved to the end of the page where there is no top layer.
  const button = (name: string) =>
    [...document.querySelectorAll("button")].find(
      (each) => each.textContent?.trim() === name,
    ) as HTMLButtonElement;
  const output = () => target.querySelector("output")?.textContent;

  it("bind:value, bind:open and bind:checked go both ways", () => {
    target = document.body.appendChild(document.createElement("div"));
    const onTabChange = vi.fn();
    app = mount(Bindings, { target, props: { onTabChange } });
    flushSync();
    expect(output()).toBe("one false false");

    // The user changes it: the owner's variable follows, and the callback hears of it.
    button("Two").click();
    flushSync();
    expect(output()).toBe("two false false");
    expect(onTabChange).toHaveBeenCalledWith("two");
    target.querySelector<HTMLInputElement>('input[type="checkbox"]')?.click();
    flushSync();
    expect(output()).toBe("two false true");
    button("Open").click();
    flushSync();
    expect(output()).toBe("two true true");
    expect(document.querySelector('[role="dialog"]')).not.toBeNull();
    button("Close").click();
    flushSync();
    expect(document.querySelector('[role="dialog"]')).toBeNull();

    // The owner changes it: the component shows it.
    button("Owner picks two").click();
    button("One").click();
    flushSync();
    expect(button("One").getAttribute("aria-selected")).toBe("true");
    button("Owner picks two").click();
    flushSync();
    expect(button("Two").getAttribute("aria-selected")).toBe("true");
    button("Owner opens").click();
    flushSync();
    expect(document.querySelector('[role="dialog"]')).not.toBeNull();
    button("Owner toggles").click();
    flushSync();
    expect(target.querySelector<HTMLInputElement>('input[type="checkbox"]')?.checked).toBe(false);
  });
});

describe("Core's options reach Core", () => {
  afterEach(() => vi.useRealTimers());

  it("a tooltip waits its openDelay before it shows", async () => {
    vi.useFakeTimers();
    const { default: TooltipDelay } = await import("./TooltipDelay.svelte");
    const target = document.body.appendChild(document.createElement("div"));
    const app = mount(TooltipDelay, { target, props: { openDelay: 500 } });
    flushSync();
    const trigger = target.querySelector("button") as HTMLButtonElement;
    trigger.dispatchEvent(new MouseEvent("pointerenter"));
    flushSync();
    // Shown, it moves to the end of the page (jsdom has no top layer).
    expect(document.querySelector('[role="tooltip"]:not([hidden])')).toBeNull();
    vi.advanceTimersByTime(500);
    flushSync();
    expect(document.querySelector('[role="tooltip"]:not([hidden])')?.textContent).toBe(
      "Save changes",
    );
    unmount(app);
    target.remove();
  });

  it("tooltips in a provider share its delay and warm-up: once one has shown, the next opens at once", async () => {
    vi.useFakeTimers();
    const { default: TooltipGroup } = await import("./TooltipGroup.svelte");
    const target = document.body.appendChild(document.createElement("div"));
    const app = mount(TooltipGroup, { target });
    flushSync();
    const [save, open] = target.querySelectorAll("button");
    const shown = () => document.querySelector('[role="tooltip"]:not([hidden])')?.textContent;
    save?.dispatchEvent(new MouseEvent("pointerenter"));
    vi.advanceTimersByTime(499);
    flushSync();
    expect(shown()).toBeUndefined();
    vi.advanceTimersByTime(1);
    flushSync();
    expect(shown()).toBe("Save the file");
    save?.dispatchEvent(new MouseEvent("pointerleave"));
    open?.dispatchEvent(new MouseEvent("pointerenter"));
    vi.advanceTimersByTime(0);
    flushSync();
    expect(shown()).toBe("Open the file");
    unmount(app);
    target.remove();
  });

  it("a menu group is named by its own label, and its items are numbered with the rest, in order", async () => {
    const { default: MenuGroups } = await import("./MenuGroups.svelte");
    const target = document.body.appendChild(document.createElement("div"));
    const chosen: string[] = [];
    const app = mount(MenuGroups, {
      target,
      props: { onSelect: (value: string) => chosen.push(value) },
    });
    flushSync();
    await Promise.resolve();
    flushSync();
    const group = target.querySelector('[role="group"]');
    const labels = target.querySelectorAll('[data-part="label"]');
    expect(group?.getAttribute("aria-labelledby")).toBe(labels[0]?.id);
    expect(labels[0]?.id).toBeTruthy();
    // A label outside a group names nothing.
    expect(labels[1]?.id ?? "").not.toBe(labels[0]?.id);
    const items = [...target.querySelectorAll('[data-part="item"]')];
    expect(items.map((item) => item.textContent?.trim())).toEqual(["New", "Name", "Date", "Close"]);
    expect(new Set(items.map((item) => item.id)).size).toBe(4);
    (items[2] as HTMLElement).click();
    flushSync();
    expect(chosen).toEqual(["date"]);
    unmount(app);
    target.remove();
  });
});
