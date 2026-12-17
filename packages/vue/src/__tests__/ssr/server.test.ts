// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createSSRApp } from "vue";
import { renderToString, type SSRContext } from "vue/server-renderer";
import { showcase } from "./showcase";

describe("server rendering", () => {
  let warn: ReturnType<typeof vi.spyOn>;
  beforeEach(() => {
    warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  });
  afterEach(() => warn.mockRestore());

  it("renders every component with renderToString, with no browser globals to touch", async () => {
    // A server: had a component reached for the page, it would have thrown.
    expect(typeof window).toBe("undefined");
    expect(typeof document).toBe("undefined");
    const context: SSRContext = {};
    const html = await renderToString(createSSRApp(showcase), context);
    const teleported = context.teleports?.["#overlays"] ?? "";

    expect(warn).not.toHaveBeenCalled();
    for (const component of ["accordion", "checkbox", "switch", "dialog", "popover", "menu"])
      expect(html).toContain(`data-wui-component="${component}"`);
    for (const component of ["select", "combobox", "tabs", "tooltip", "button", "aspect-ratio"])
      expect(html).toContain(`data-wui-component="${component}"`);
    // State is rendered: what is open, chosen and checked.
    expect(html).toMatch(/aria-expanded="true"[^>]*>(<!--\[-->)?Shipping/);
    expect(html).toContain('<span class="wui-select__value">Banana</span>');
    expect(html).toMatch(/<input[^>]*name="fruit"[^>]*value="banana"/);
    expect(html).toMatch(
      /<input[^>]*value="Apple"[^>]*role="combobox"|role="combobox"[^>]*value="Apple"/,
    );
    expect(html).toMatch(/<input[^>]*type="checkbox"[^>]*checked/);
    expect(html).toContain('aria-checked="mixed"');
    expect(html).toMatch(/role="tabpanel"[^>]*>Profile panel/);
    expect(html).toMatch(/role="dialog"[^>]*aria-label="Display settings"/);
    // The dialog goes where Vue's server renderer puts what is teleported, for the page to place.
    expect(teleported).toMatch(/role="dialog"[^>]*aria-modal="true"/);
    // Deterministic IDs: the same render gives the same markup.
    expect(await renderToString(createSSRApp(showcase), {})).toBe(html);
  });
});
