/*
 * An Input or Textarea given the native lowercase `maxlength` / `readonly`, the camelCase prop, or
 * both: an explicit prop wins; without one the consumer's native attribute is kept.
 */
import { afterEach, describe, expect, it } from "vitest";
import { type Component, createApp, defineComponent, nextTick } from "vue";
import { Input, Textarea } from "../index";

const apps: Array<{ unmount: () => void }> = [];

async function mount(template: string) {
  const container = document.createElement("div");
  document.body.append(container);
  const app = createApp(
    defineComponent({ components: { Input, Textarea } as Record<string, Component>, template }),
  );
  app.mount(container);
  apps.push(app);
  await nextTick();
  return container;
}

afterEach(() => {
  for (const app of apps.splice(0)) app.unmount();
  document.body.replaceChildren();
});

describe("Input native attributes", () => {
  it("keeps the lowercase native attributes when no prop is given", async () => {
    const el = (await mount(`<Input aria-label="Zip" maxlength="5" readonly />`)).querySelector(
      "input",
    );
    expect(el?.getAttribute("maxlength")).toBe("5");
    expect(el?.readOnly).toBe(true);
  });

  it("applies the camelCase props", async () => {
    const el = (
      await mount(`<Input aria-label="Zip" :maxLength="7" :readOnly="true" />`)
    ).querySelector("input");
    expect(el?.getAttribute("maxlength")).toBe("7");
    expect(el?.readOnly).toBe(true);
  });

  it("applies the kebab-case props of a template", async () => {
    const el = (await mount(`<Input aria-label="Zip" :max-length="8" read-only />`)).querySelector(
      "input",
    );
    expect(el?.getAttribute("maxlength")).toBe("8");
    expect(el?.readOnly).toBe(true);
  });

  it("lets the prop win over a different native attribute", async () => {
    const el = (
      await mount(`<Input aria-label="Zip" :maxLength="7" maxlength="9" />`)
    ).querySelector("input");
    expect(el?.getAttribute("maxlength")).toBe("7");
  });
});

describe("Textarea native attributes", () => {
  it("keeps the lowercase native maxlength when no prop is given", async () => {
    const el = (await mount(`<Textarea aria-label="Bio" maxlength="40" />`)).querySelector(
      "textarea",
    );
    expect(el?.getAttribute("maxlength")).toBe("40");
  });

  it("applies the camelCase prop", async () => {
    const el = (await mount(`<Textarea aria-label="Bio" :maxLength="30" />`)).querySelector(
      "textarea",
    );
    expect(el?.getAttribute("maxlength")).toBe("30");
  });

  it("applies the kebab-case prop of a template", async () => {
    const el = (await mount(`<Textarea aria-label="Bio" :max-length="31" />`)).querySelector(
      "textarea",
    );
    expect(el?.getAttribute("maxlength")).toBe("31");
  });

  it("lets the prop win over a different native attribute", async () => {
    const el = (
      await mount(`<Textarea aria-label="Bio" :maxLength="30" maxlength="50" />`)
    ).querySelector("textarea");
    expect(el?.getAttribute("maxlength")).toBe("30");
  });
});
