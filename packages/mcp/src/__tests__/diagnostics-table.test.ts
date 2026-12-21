import { DIAGNOSTIC_CODES } from "@weiui/core";
import { describe, expect, it } from "vitest";
import { DIAGNOSTIC_FIXES, diagnosticEntries, findDiagnostic } from "../diagnostics-table.js";
import { LINT_RULES } from "../rules.js";

describe("diagnostics table", () => {
  it("has a fix for every usage rule and every runtime code, and none for a code that is gone", () => {
    const codes = [...LINT_RULES.map((rule) => rule.code), ...Object.keys(DIAGNOSTIC_CODES)];
    for (const code of codes) expect(DIAGNOSTIC_FIXES[code], code).toBeTruthy();
    expect(Object.keys(DIAGNOSTIC_FIXES).sort()).toEqual([...codes].sort());
  });

  it("finds a code in any case and lists usage rules before runtime codes", () => {
    expect(findDiagnostic(" wui205 ")?.source).toBe("runtime");
    const entries = diagnosticEntries();
    expect(entries[0]?.code).toBe("WUI001");
    expect(entries.findIndex((entry) => entry.source === "runtime")).toBe(LINT_RULES.length);
  });
});
