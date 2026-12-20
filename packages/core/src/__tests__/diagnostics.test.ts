import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  configureDiagnostics,
  DIAGNOSTIC_CODES,
  describeDiagnostic,
  invariant,
  resetDiagnostics,
  warnOnce,
} from "../diagnostics";

describe("diagnostics", () => {
  let warn: ReturnType<typeof vi.spyOn>;
  beforeEach(() => {
    warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    configureDiagnostics({ silence: false });
    resetDiagnostics();
  });
  afterEach(() => {
    warn.mockRestore();
    vi.unstubAllEnvs();
  });

  it("lists every code in one table", () => {
    expect(Object.keys(DIAGNOSTIC_CODES)).toEqual([
      "WUI101",
      "WUI102",
      "WUI103",
      "WUI104",
      "WUI105",
      "WUI106",
      "WUI107",
      "WUI108",
      "WUI109",
      "WUI110",
      "WUI111",
      "WUI112",
      "WUI201",
      "WUI202",
      "WUI203",
      "WUI204",
      "WUI205",
      "WUI206",
      "WUI207",
      "WUI208",
      "WUI209",
      "WUI210",
    ]);
  });

  it("formats the code, the fix and the docs path", () => {
    warnOnce("WUI104", describeDiagnostic("An input has no label", "add a label"));
    expect(warn).toHaveBeenCalledWith(
      "[WeiUI WUI104] An input has no label. How to fix it: add a label. See /docs/diagnostics#wui104",
    );
  });

  it("reports one message once", () => {
    warnOnce("WUI105", "same.");
    warnOnce("WUI105", "same.");
    warnOnce("WUI105", "other.");
    expect(warn).toHaveBeenCalledTimes(2);
  });

  it("is silenced for one code or for all of them", () => {
    configureDiagnostics({ silence: ["WUI105"] });
    warnOnce("WUI105", "a.");
    warnOnce("WUI104", "b.");
    expect(warn).toHaveBeenCalledTimes(1);
    configureDiagnostics({ silence: true });
    warnOnce("WUI107", "c.");
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it("is silent in production, and its error is only the code", () => {
    vi.stubEnv("NODE_ENV", "production");
    warnOnce("WUI105", "x.");
    expect(warn).not.toHaveBeenCalled();
    expect(() => invariant(false, "WUI101", "long text.")).toThrow("[WeiUI WUI101]");
    expect(() => invariant(false, "WUI101", "long text.")).not.toThrow(/long text/);
  });

  it("throws the whole message in development", () => {
    expect(() => invariant(false, "WUI101", "Put it inside.")).toThrow(
      "[WeiUI WUI101] Put it inside. See /docs/diagnostics#wui101",
    );
    expect(() => invariant(true, "WUI101", "x")).not.toThrow();
  });
});
