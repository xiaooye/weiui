import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createTheme, DEFAULT_THEME_INPUT, themeToCss } from "@weiui/tokens";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { messagesOf } from "../../../../i18n/index";
import { ThemeBuilder } from "../components/ThemeBuilder";
import {
  DEFAULT_VALUES,
  exportCss,
  exportDtcg,
  previewCss,
  toThemeInput,
} from "../lib/theme-state";

const t = messagesOf("en").themes;
const DEFAULT_THEME = createTheme(DEFAULT_THEME_INPUT);

const previewStyle = (container: HTMLElement) =>
  container.querySelector("style")?.textContent ?? "";
const pairRows = (container: HTMLElement) =>
  container.querySelectorAll("table[data-kind] tbody tr");

beforeEach(() => {
  window.history.replaceState(null, "", "/themes");
});
afterEach(() => {
  vi.restoreAllMocks();
});

describe("ThemeBuilder", () => {
  it("renders the default theme on the server: preview, tables and exports in the HTML", () => {
    const html = renderToString(<ThemeBuilder locale="en" />);
    expect(html).toContain("data-wui-theme-preview");
    expect(html).toContain("[data-wui-theme-preview].dark {");
    expect(html).toContain("color.primary-foreground");
    expect(html).toContain("--wui-color-primary:");
    expect(html).toContain("createTheme(");
  });

  it("shows one table row per pair of theme.pairs, with its measured values", () => {
    const { container } = render(<ThemeBuilder locale="en" />);
    const rows = pairRows(container);
    expect(rows).toHaveLength(DEFAULT_THEME.pairs.length);
    const first = DEFAULT_THEME.pairs[0];
    const row = rows[0] as HTMLElement;
    expect(row.dataset.fg).toBe(first?.fg);
    expect(row.dataset.bg).toBe(first?.bg);
    expect(Number(row.dataset.ratio)).toBe(first?.ratio);
    expect(container.querySelectorAll("table[data-kind] thead th[scope=col]").length).toBe(6 * 5);
    expect(previewStyle(container)).toBe(previewCss(DEFAULT_THEME));
  });

  it("applies a new brand color to the preview and the address", async () => {
    const user = userEvent.setup();
    const { container } = render(<ThemeBuilder locale="en" />);
    const brand = screen.getByLabelText(t.brand);
    await user.clear(brand);
    await user.type(brand, "#e11d48{Enter}");
    const theme = createTheme(toThemeInput({ ...DEFAULT_VALUES, brand: "#e11d48" }));
    expect(previewStyle(container)).toBe(previewCss(theme));
    expect(new URLSearchParams(window.location.search).get("brand")).toBe("#e11d48");
  });

  it("shows createTheme's error on the field and keeps the last valid theme", async () => {
    const user = userEvent.setup();
    const { container } = render(<ThemeBuilder locale="en" />);
    const before = previewStyle(container);
    const brand = screen.getByLabelText(t.brand);
    await user.clear(brand);
    await user.type(brand, "not a color{Enter}");
    expect(screen.getByText(/createTheme: "brand" must be a CSS color/)).toBeInTheDocument();
    expect(brand).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByText(t.keptPrevious)).toBeInTheDocument();
    expect(previewStyle(container)).toBe(before);
    expect(pairRows(container)).toHaveLength(DEFAULT_THEME.pairs.length);
    expect(window.location.search).toBe("");
  });

  it("opens the theme the address names", async () => {
    window.history.replaceState(null, "", "/themes?density=compact&radius=0");
    const { container } = render(<ThemeBuilder locale="en" />);
    const theme = createTheme(toThemeInput({ ...DEFAULT_VALUES, density: "compact", radius: "0" }));
    await waitFor(() => expect(previewStyle(container)).toBe(previewCss(theme)));
    expect(themeToCss(theme)).not.toBe(themeToCss(DEFAULT_THEME));
  });

  it("names every input by its field's label, and switches the preview's scheme alone", async () => {
    const user = userEvent.setup();
    const { container } = render(<ThemeBuilder locale="zh" />);
    const zh = messagesOf("zh").themes;
    for (const label of [zh.brand, zh.neutral, zh.fontSans, zh.fontMono, zh.fontDisplay]) {
      expect(screen.getByRole("textbox", { name: label })).toBeInTheDocument();
    }
    expect(screen.getByRole("slider", { name: zh.radius })).toBeInTheDocument();
    expect(screen.getByRole("radiogroup", { name: zh.density })).toBeInTheDocument();
    const preview = container.querySelector("[data-wui-theme-preview]") as HTMLElement;
    expect(preview.classList.contains("dark")).toBe(false);
    await user.click(
      within(screen.getByRole("group", { name: zh.previewScheme })).getByRole("button", {
        name: zh.dark,
      }),
    );
    expect(preview.classList.contains("dark")).toBe(true);
    expect(document.documentElement.classList.contains("dark")).toBe(false);
  });

  it("copies the CSS export and says so through the page's live region", async () => {
    const user = userEvent.setup();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
    render(<ThemeBuilder locale="en" />);
    await user.click(screen.getByRole("button", { name: t.copyCss }));
    expect(writeText).toHaveBeenCalledWith(exportCss(DEFAULT_THEME, DEFAULT_VALUES));
    await waitFor(() =>
      expect(
        [...document.querySelectorAll("[aria-live]")].some((region) =>
          region.textContent?.includes(t.cssCopied),
        ),
      ).toBe(true),
    );
  });

  it("exports DTCG JSON for each scheme, and copies the dark one with its own announcement", async () => {
    const user = userEvent.setup();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
    const { container } = render(<ThemeBuilder locale="en" />);
    await user.click(screen.getByRole("tab", { name: t.exportDtcg }));
    for (const scheme of ["light", "dark"] as const) {
      expect(container.querySelector(`[data-export="dtcg-${scheme}"]`)?.textContent).toBe(
        exportDtcg(DEFAULT_THEME, DEFAULT_VALUES, scheme),
      );
    }
    await user.click(screen.getByRole("button", { name: t.copyDtcgDark }));
    expect(writeText).toHaveBeenCalledWith(exportDtcg(DEFAULT_THEME, DEFAULT_VALUES, "dark"));
    await waitFor(() =>
      expect(
        [...document.querySelectorAll("[aria-live]")].some((region) =>
          region.textContent?.includes(t.dtcgDarkCopied),
        ),
      ).toBe(true),
    );
    expect(screen.getByRole("button", { name: t.dtcgDarkCopied })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: t.copyDtcgLight })).toBeInTheDocument();
  });
});
