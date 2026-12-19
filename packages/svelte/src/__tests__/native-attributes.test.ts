/*
 * An Input or Textarea given the native lowercase `maxlength` / `readonly`, the camelCase prop, or
 * both: an explicit prop wins; without one the consumer's native attribute is kept.
 */
import { flushSync, mount, unmount } from "svelte";
import { afterEach, describe, expect, it } from "vitest";
import Input from "../components/Input/Input.svelte";
import Textarea from "../components/Textarea/Textarea.svelte";

const mounted: Array<Record<string, unknown>> = [];

function render(component: unknown, props: Record<string, unknown>): HTMLElement {
  const target = document.createElement("div");
  document.body.append(target);
  mounted.push(
    mount(component as never, { target, props: { "aria-label": "Field", ...props } as never }),
  );
  flushSync();
  return target;
}

afterEach(() => {
  for (const app of mounted.splice(0)) unmount(app);
  document.body.replaceChildren();
});

describe("Input native attributes", () => {
  it("keeps the lowercase native attributes when no prop is given", () => {
    const el = render(Input, { maxlength: "5", readonly: true }).querySelector("input");
    expect(el?.getAttribute("maxlength")).toBe("5");
    expect(el?.readOnly).toBe(true);
  });

  it("applies the camelCase props", () => {
    const el = render(Input, { maxLength: 7, readOnly: true }).querySelector("input");
    expect(el?.getAttribute("maxlength")).toBe("7");
    expect(el?.readOnly).toBe(true);
  });

  it("lets the prop win over a different native attribute", () => {
    const el = render(Input, { maxLength: 7, maxlength: "9" }).querySelector("input");
    expect(el?.getAttribute("maxlength")).toBe("7");
  });
});

describe("Textarea native attributes", () => {
  it("keeps the lowercase native maxlength when no prop is given", () => {
    const el = render(Textarea, { maxlength: "40" }).querySelector("textarea");
    expect(el?.getAttribute("maxlength")).toBe("40");
  });

  it("applies the camelCase prop", () => {
    const el = render(Textarea, { maxLength: 30 }).querySelector("textarea");
    expect(el?.getAttribute("maxlength")).toBe("30");
  });

  it("lets the prop win over a different native attribute", () => {
    const el = render(Textarea, { maxLength: 30, maxlength: "50" }).querySelector("textarea");
    expect(el?.getAttribute("maxlength")).toBe("30");
  });
});
