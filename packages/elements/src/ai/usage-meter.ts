// Generated from packages/core/src/blueprint/components/ai/usage-meter.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated a700178a0a23c9b0
import { createUsageMeterController, type UsageThresholds } from "@weiui/core/ai";
import { announcer } from "../runtime/ai.js";
import { aiStringsFor } from "../runtime/ai-strings.js";
import {
  type Dyn,
  define,
  type Family,
  type Place,
  WuiElement,
  w,
  type X,
} from "../runtime/element.js";
import { binding } from "../runtime/models.js";
import { locale, reducedMotion } from "../runtime/provided.js";
import { el, hide, text } from "../runtime/render.js";
import { syncs } from "../runtime/syncs.js";

/** The events `<wui-usage-meter>` and its parts dispatch. */
export interface WuiUsageMeterEventMap extends HTMLElementEventMap {}

/** UsageMeter's plan, compiled: its parts, its models and its controller. */
const family: Family = {
  t: "usage-meter",
  root: {
    n: "UsageMeter",
    r: (x: X, pl: Place) => {
      el(
        x,
        pl,
        "1",
        { m: ["div", "root", 1] },
        (node: Element) => {
          w(x, node, x.c.getRootProps?.(), []);
        },
        (pl: Place) => {
          el(
            x,
            pl,
            "2",
            { m: ["span", "label"] },
            (node: Element) => {
              w(x, node, x.c.getLabelProps?.(), []);
            },
            (pl: Place) => {
              text(x, pl, "3", x.c.getLabel?.());
            },
          );
          el(
            x,
            pl,
            "4",
            { m: ["span", "track"], q: [["span", "bar"]] },
            (node: Element) => {
              w(x, node, x.c.getTrackProps?.(), []);
            },
            (pl: Place) => {
              el(x, pl, "5", { m: ["span", "bar"] }, (node: Element) => {
                w(x, node, x.c.getBarProps?.(), []);
              });
            },
          );
          el(
            x,
            pl,
            "6",
            { m: ["span", "value"] },
            (node: Element) => {
              w(x, node, x.c.getValueProps?.(), []);
            },
            (pl: Place) => {
              text(x, pl, "7", x.c.getValueText?.());
            },
          );
          if (!((x.c.getLevelProps?.() as unknown as Dyn)?.attributes as unknown as Dyn)?.hidden) {
            el(
              x,
              pl,
              "9",
              { m: ["span", "level"] },
              (node: Element) => {
                w(x, node, x.c.getLevelProps?.(), []);
              },
              (pl: Place) => {
                text(x, pl, "10", x.c.getLevelText?.());
              },
            );
          } else {
            hide(x, [["span", "level"]]);
          }
        },
      );
    },
    p: {
      id: [2],
      used: [4],
      max: [4],
      label: [2],
      thresholds: [16],
      valueText: [2],
      compact: [1, true],
    },
    b: [[syncs, [["syncUsage", (x: X) => [x.p("used"), x.p("max")], 1]]]],
  },
  k: ["bar", "label", "level", "root", "track", "value"],
  ctl: (x: X) =>
    createUsageMeterController({
      id: x.s.id(),
      used: () => x.p("used"),
      max: () => x.p("max"),
      label: () => x.p("label"),
      thresholds: () => x.p("thresholds"),
      valueText: () => x.p("valueText"),
      compact: () => x.p("compact"),
      strings: () => aiStringsFor(x.s.h),
      locale: () => locale(x.s.h),
      announcer: announcer(x),
      reducedMotion: () => reducedMotion(),
    } as never),
  cb: binding,
};

/**
 * `<wui-usage-meter>`: UsageMeter, upgraded in place from the HTML a consumer writes (see the
 * README's reference).
 */
export class WuiUsageMeterElement extends WuiElement<WuiUsageMeterEventMap> {
  static override readonly family: Family = family;

  declare used: number;

  declare max: number;

  declare label: string | undefined;

  declare thresholds: UsageThresholds | undefined;

  /** What assistive technology reads for the value. */
  declare valueText: string | undefined;

  /** Whether the visible value is short ("12K / 200K"). */
  declare compact: boolean;
}

/** Registers `<wui-usage-meter>`; safe to call more than once. */
export function defineUsageMeter(): void {
  define("wui-usage-meter", WuiUsageMeterElement);
}

declare global {
  interface HTMLElementTagNameMap {
    "wui-usage-meter": WuiUsageMeterElement;
  }
}
