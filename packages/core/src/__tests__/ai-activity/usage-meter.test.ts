import { afterEach, describe, expect, it, vi } from "vitest";
import { createUsageMeterController } from "../../ai";
import { resetDiagnostics } from "../../diagnostics";
import { fakeClock, listen } from "./helpers";

function meter(used: number, max = 200_000, more: Record<string, unknown> = {}) {
  const clock = fakeClock();
  const { announcer, flush } = listen(clock);
  let now = { used, max };
  const controller = createUsageMeterController({
    id: "u",
    used: () => now.used,
    max: () => now.max,
    announcer,
    ...more,
  });
  const set = (next: number) => {
    now = { ...now, used: next };
    controller.syncUsage(now.used, now.max);
  };
  return { controller, set, flush };
}

afterEach(() => {
  resetDiagnostics();
  vi.restoreAllMocks();
});

describe("createUsageMeterController", () => {
  it("is a meter named by its label, its value said as text", () => {
    const { controller } = meter(12_000);
    expect(controller.getRootProps().attributes).toMatchObject({
      role: "meter",
      "aria-valuemin": 0,
      "aria-valuemax": 200_000,
      "aria-valuenow": 12_000,
      "aria-valuetext": "12,000 of 200,000 tokens used, 6%",
      "aria-labelledby": "u-label",
      "data-level": "ok",
    });
    expect(controller.getLabel()).toBe("Context used");
    expect(controller.getValueText()).toBe("12K / 200K");
    expect(controller.getBarProps().style).toEqual({ "inline-size": "6%" });
    expect(controller.getBarProps().attributes?.["aria-hidden"]).toBe(true);
  });

  it("says the level in words, visibly and in the value text, never by color alone", () => {
    const { controller } = meter(170_000);
    expect(controller.getState().level).toBe("warn");
    expect(controller.getLevelText()).toBe("Almost full");
    expect(controller.getLevelProps().attributes?.hidden).toBe(false);
    expect(controller.getRootProps().attributes?.["aria-valuetext"]).toBe(
      "170,000 of 200,000 tokens used, 85%, Almost full",
    );
    expect(meter(195_000).controller.getLevelText()).toBe("Nearly full");
    expect(meter(1).controller.getLevelProps().attributes?.hidden).toBe(true);
  });

  it("announces crossing into warn and into critical, once each, never going down", () => {
    const { set, flush } = meter(100_000);
    set(165_000);
    set(166_000);
    set(100_000);
    set(199_000);
    expect(flush()).toEqual(["polite: Context almost full Context nearly full"]);
  });

  it("writes full numbers when not compact, and takes its own thresholds and value text", () => {
    const { controller } = meter(500, 1000, {
      compact: false,
      thresholds: { warn: 0.4, critical: 0.9 },
      valueText: "Half the budget",
    });
    expect(controller.getValueText()).toBe("500 / 1,000");
    expect(controller.getState().level).toBe("warn");
    expect(controller.getRootProps().attributes?.["aria-valuetext"]).toBe(
      "Half the budget, Almost full",
    );
  });

  it("takes the default thresholds while its accessor answers nothing", () => {
    const { controller } = meter(170_000, 200_000, { thresholds: () => undefined });
    expect(controller.getState().level).toBe("warn");
  });

  it("clamps a value outside 0…max and reports WUI209", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { controller } = meter(300_000);
    expect(controller.getRootProps().attributes?.["aria-valuenow"]).toBe(200_000);
    expect(controller.getState().percent).toBe(100);
    expect(warn.mock.calls.flat().join(" ")).toContain("WUI209");
  });
});
