/*
 * UsageMeter (docs/design/ai-components.md §8.6): how much of a token or context budget is used, as
 * a `meter` whose value assistive technology reads as text ("160,000 of 200,000 tokens used, 80%,
 * Almost full"). The level is said in words as well as color, and crossing into a higher level is
 * announced once.
 */

import {
  baseController,
  type Controller,
  clamp,
  type Live,
  live,
  updateStore,
} from "../../controllers/shared";
import { describeDiagnostic, warnOnce } from "../../diagnostics";
import { semanticPart, type WeiDOMProps } from "../../dom";
import { createIds } from "../../ids";
import { createStore } from "../../store";
import { announceThrough } from "../announcer";
import { type AiControllerOptions, aiTextFor } from "../options";

export type UsageLevel = "ok" | "warn" | "critical";

export interface UsageMeterState {
  level: UsageLevel;
  /** 0–100. */
  percent: number;
}

export interface UsageThresholds {
  /** The share of `max`, 0–1, from which the level is `warn`. */
  warn: number;
  /** The share of `max`, 0–1, from which the level is `critical`. */
  critical: number;
}

export interface UsageMeterOptions extends AiControllerOptions {
  id: string;
  /** @remarks Amount of the resource already consumed. */
  used: Live<number>;
  /** @remarks Total capacity against which the used amount is measured. */
  max: Live<number>;
  /** @remarks Accessible name or displayed label for the resource being measured.  @default "Context used" */
  label?: Live<string | undefined>;
  /** @remarks Usage ratios at which the meter changes its severity indication.  @default { warn: 0.8, critical: 0.95 } */
  thresholds?: Live<UsageThresholds | undefined>;
  /** What assistive technology reads for the value. @default "{used} of {max} tokens used, {percent}" */
  valueText?: Live<string | undefined>;
  /** Whether the visible value is short ("12K / 200K"). @default true */
  compact?: Live<boolean>;
}

export interface UsageMeterController extends Controller<UsageMeterState> {
  /**
   * Tells the controller the owner's numbers now. Rising into `warn` or `critical` is announced;
   * the numbers it was created with are the baseline, never announced.
   */
  syncUsage(used: number, max: number): void;
  getLabel(): string;
  /** The visible value: "12K / 200K". */
  getValueText(): string;
  /** The visible level: "Almost full", "Nearly full"; empty while ok. */
  getLevelText(): string;
  getRootProps(): WeiDOMProps;
  getLabelProps(): WeiDOMProps;
  getTrackProps(): WeiDOMProps;
  getBarProps(): WeiDOMProps;
  getValueProps(): WeiDOMProps;
  getLevelProps(): WeiDOMProps;
}

const COMPONENT = "usage-meter";
const RANK: Record<UsageLevel, number> = { ok: 0, warn: 1, critical: 2 };

export function createUsageMeterController(options: UsageMeterOptions): UsageMeterController {
  const ids = createIds(COMPONENT, options.id);
  const text = aiTextFor(options);
  const locale = () => live(options.locale ?? "en");

  const measure = (used: number, max: number): UsageMeterState & { used: number; max: number } => {
    if (!(max > 0) || !(used >= 0) || used > max)
      warnOnce(
        "WUI209",
        describeDiagnostic(
          `A usage meter was given ${used} of ${max}: the value must lie in 0…max and max must be positive, so it shows the nearest value that does`,
          "pass `used` between 0 and `max`, and a `max` above 0",
        ),
      );
    const safeMax = max > 0 && Number.isFinite(max) ? max : 1;
    const safeUsed = clamp(Number.isFinite(used) ? used : 0, 0, safeMax);
    const ratio = safeUsed / safeMax;
    const { warn, critical } = live(options.thresholds) ?? { warn: 0.8, critical: 0.95 };
    const level: UsageLevel = ratio >= critical ? "critical" : ratio >= warn ? "warn" : "ok";
    return { level, percent: ratio * 100, used: safeUsed, max: safeMax };
  };
  const now = () => measure(live(options.used), live(options.max));

  const initial = now();
  const store = createStore<UsageMeterState>({ level: initial.level, percent: initial.percent });

  const percentText = (percent: number) =>
    new Intl.NumberFormat(locale(), { style: "percent", maximumFractionDigits: 0 }).format(
      percent / 100,
    );
  const levelText = (level: UsageLevel) => (level === "ok" ? "" : text(`usage.level.${level}`));
  const valueText = () => {
    const usage = now();
    const said =
      live(options.valueText) ??
      text("usage.valueText", {
        used: usage.used,
        max: usage.max,
        percent: percentText(usage.percent),
      });
    const level = levelText(usage.level);
    return level === "" ? said : `${said}, ${level}`;
  };

  return {
    ...baseController(store),
    syncUsage(used, max) {
      const before = store.getState().level;
      const after = measure(used, max);
      updateStore(store, { level: after.level, percent: after.percent });
      if (RANK[after.level] > RANK[before])
        announceThrough(
          options.announcer,
          "UsageMeter",
          text(after.level === "critical" ? "usage.announce.critical" : "usage.announce.warn"),
        );
    },
    getLabel: () => live(options.label) ?? text("usage.label"),
    getValueText() {
      const usage = now();
      const format = new Intl.NumberFormat(
        locale(),
        live(options.compact ?? true) ? { notation: "compact" } : {},
      );
      return `${format.format(usage.used)} / ${format.format(usage.max)}`;
    },
    getLevelText: () => levelText(now().level),
    getRootProps() {
      const usage = now();
      return {
        attributes: {
          ...semanticPart(COMPONENT, "root"),
          role: "meter",
          "aria-valuemin": 0,
          "aria-valuemax": usage.max,
          "aria-valuenow": usage.used,
          "aria-valuetext": valueText(),
          "aria-labelledby": ids.part("label"),
          "data-level": usage.level,
        },
      };
    },
    getLabelProps: () => ({
      attributes: { ...semanticPart(COMPONENT, "label"), id: ids.part("label") },
    }),
    getTrackProps: () => ({
      attributes: { ...semanticPart(COMPONENT, "track"), "aria-hidden": true },
    }),
    getBarProps: () => {
      const usage = now();
      return {
        attributes: {
          ...semanticPart(COMPONENT, "bar"),
          "aria-hidden": true,
          "data-level": usage.level,
        },
        style: { "inline-size": `${Math.round(usage.percent * 100) / 100}%` },
      };
    },
    getValueProps: () => ({ attributes: semanticPart(COMPONENT, "value") }),
    getLevelProps: () => {
      const level = now().level;
      return {
        attributes: {
          ...semanticPart(COMPONENT, "level"),
          "data-level": level,
          hidden: level === "ok",
        },
      };
    },
  };
}
