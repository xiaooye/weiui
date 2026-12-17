import { flushSync, mount, unmount } from "svelte";
import { afterEach, describe, expect, it, vi } from "vitest";
import { partProps } from "../binding.svelte.ts";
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

  const button = (name: string) =>
    [...target.querySelectorAll("button")].find(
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
    expect(target.querySelector('[role="dialog"]')).not.toBeNull();
    button("Close").click();
    flushSync();
    expect(target.querySelector('[role="dialog"]')).toBeNull();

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
    expect(target.querySelector('[role="dialog"]')).not.toBeNull();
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
    expect(target.querySelector('[role="tooltip"]')).toBeNull();
    vi.advanceTimersByTime(500);
    flushSync();
    expect(target.querySelector('[role="tooltip"]')?.textContent).toBe("Save changes");
    unmount(app);
    target.remove();
  });
});
