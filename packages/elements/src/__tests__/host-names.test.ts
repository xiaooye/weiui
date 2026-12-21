/*
 * The names a consumer writes on `<wui-x>` itself (`aria-label`, `aria-labelledby`,
 * `aria-describedby`), where the element is not the control: they are the control's — the element
 * the consumer's attributes go to, as React, Vue and Svelte put them there — and the element has
 * them empty, so nothing is named twice. The scenario `named-on-the-component` checks the names
 * in every runtime; here, what changes later and what the consumer wrote inside.
 */
import { afterEach, describe, expect, it } from "vitest";
import { defineAll } from "../index";
import { flush, mount } from "./run";

defineAll();

afterEach(() => {
  document.body.replaceChildren();
});

const NAMES = ["aria-label", "aria-labelledby", "aria-describedby"];
/** The naming attributes `node` has with a value: an empty one names and describes nothing. */
const own = (node: Element) =>
  Object.fromEntries(
    NAMES.flatMap((name) => (node.getAttribute(name) ? [[name, node.getAttribute(name)]] : [])),
  );

describe("names written on the element", () => {
  it.each([
    ["wui-input", "input"],
    ["wui-textarea", "textarea"],
    ["wui-search-input", "input"],
    ["wui-checkbox", "input"],
    ["wui-switch", "input"],
    ["wui-button", "button"],
    ["wui-link", "a"],
    ["wui-form", "form"],
  ])("%s: the %s it makes has them, the element none", async (tag, control) => {
    const root = mount(`<${tag} aria-label="Name" aria-labelledby="ref"></${tag}>`);
    await flush();
    const host = root.querySelector(tag) as HTMLElement;
    expect(own(host)).toEqual({});
    expect(own(host.querySelector(control) as Element)).toMatchObject({
      "aria-label": "Name",
      "aria-labelledby": "ref",
    });
  });

  it("a name changed later on the element is the control's; one taken off goes from it", async () => {
    const root = mount('<wui-input aria-label="Email"></wui-input>');
    await flush();
    const host = root.querySelector("wui-input") as HTMLElement;
    const input = host.querySelector("input") as HTMLInputElement;
    host.setAttribute("aria-label", "Work email");
    await flush();
    expect(input.getAttribute("aria-label")).toBe("Work email");
    expect(own(host)).toEqual({});
    host.removeAttribute("aria-label");
    await flush();
    expect(input.hasAttribute("aria-label")).toBe(false);
    expect(host.hasAttribute("aria-label")).toBe(false);
  });

  it("a description on the element is the control's, beside its field's (Core reads it)", async () => {
    const root = mount(
      '<span id="hint">Hint</span><wui-input aria-describedby="hint"></wui-input>',
    );
    await flush();
    const host = root.querySelector("wui-input") as HTMLElement;
    expect(own(host)).toEqual({});
    expect(host.querySelector("input")?.getAttribute("aria-describedby")).toBe("hint");
  });

  it("the consumer's own name on the control it wrote stays; the element's goes nowhere else", async () => {
    const root = mount('<wui-input aria-label="Outer"><input aria-label="Inner"></wui-input>');
    await flush();
    expect(root.querySelector("input")?.getAttribute("aria-label")).toBe("Inner");
  });

  it("taken off the page, the element's names are still the consumer's to read and write", async () => {
    const root = mount('<wui-checkbox aria-label="Subscribe"></wui-checkbox>');
    await flush();
    const host = root.querySelector("wui-checkbox") as HTMLElement;
    host.remove();
    root.append(host);
    await flush();
    expect(host.querySelector("input")?.getAttribute("aria-label")).toBe("Subscribe");
    expect(own(host)).toEqual({});
  });

  it("an element that is its control's group keeps its name (a one-time code)", async () => {
    const root = mount('<wui-input-otp aria-label="PIN" length="4"></wui-input-otp>');
    await flush();
    expect(root.querySelector("wui-input-otp")?.getAttribute("aria-label")).toBe("PIN");
  });
});
