import { describe, expect, it } from "vitest";
import {
  dialogStrings,
  enStrings,
  localized,
  localizedStrings,
  mergeStrings,
  resolveStrings,
  spinnerStrings,
} from "../i18n";

describe("resolveStrings", () => {
  it("is the defaults themselves when nothing was given", () => {
    expect(resolveStrings(dialogStrings, undefined)).toBe(dialogStrings);
  });

  it("puts what was given over the defaults, and keeps the result while both are the same", () => {
    const given = { close: "关闭" };
    const first = resolveStrings(dialogStrings, given);
    expect(first).toEqual({ ...dialogStrings, close: "关闭" });
    expect(resolveStrings(dialogStrings, given)).toBe(first);
    expect(resolveStrings(dialogStrings, { close: "关闭" })).not.toBe(first);
  });

  it("merges again when the same entries are read over other defaults", () => {
    const given = { label: "加载中" };
    const first = resolveStrings(spinnerStrings, given);
    const other = resolveStrings({ label: "Busy", extra: "x" }, given);
    expect(other).toEqual({ label: "加载中", extra: "x" });
    expect(other).not.toBe(first);
  });
});

describe("mergeStrings", () => {
  it("is the other side when one is missing", () => {
    const override = { dialog: { close: "Fermer" } };
    expect(mergeStrings(undefined, undefined)).toBeUndefined();
    expect(mergeStrings(undefined, override)).toBe(override);
    expect(mergeStrings(override, undefined)).toBe(override);
  });

  it("merges two overrides group by group, and holds no group neither names", () => {
    const merged = mergeStrings(
      { dialog: { close: "Fermer" }, spinner: { label: "Chargement" } },
      { spinner: { label: "Patientez" } },
    );
    expect(merged).toEqual({ dialog: { close: "Fermer" }, spinner: { label: "Patientez" } });
    expect(Object.keys(merged ?? {})).toEqual(["dialog", "spinner"]);
  });

  it("over the whole table, leaves a group the override leaves out as the table's own", () => {
    const merged = mergeStrings(enStrings, { dialog: { close: "Fermer" } });
    expect(merged.dialog.close).toBe("Fermer");
    expect(merged.spinner).toBe(enStrings.spinner);
  });
});

describe("localizedStrings", () => {
  it("reads the strings and the locale when asked, and has no formatting of its own", () => {
    let strings: { close: string } | undefined;
    let locale: string | undefined;
    const text = localizedStrings(dialogStrings, { strings: () => strings, locale: () => locale });
    expect(text.strings()).toBe(dialogStrings);
    expect(text.locale()).toBe("en-US");
    strings = { close: "关闭" };
    locale = "zh-CN";
    expect(text.strings().close).toBe("关闭");
    expect(text.strings()).toBe(text.strings());
    expect(text.locale()).toBe("zh-CN");
    expect("format" in text).toBe(false);
  });

  it("is what `localized` adds the locale's rules to", () => {
    const text = localized(dialogStrings, { locale: "de-DE" });
    expect(text.strings()).toBe(dialogStrings);
    expect(text.format().number(1234.5)).toBe("1.234,5");
  });
});
