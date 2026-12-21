// Generated from packages/core/src/blueprint/components/ai/working-status.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated b1bd916f1c4940bd
import { createWorkingStatusController } from "@weiui/core/ai";
import { active } from "../runtime/active.js";
import { announcer } from "../runtime/ai.js";
import { aiStringsFor } from "../runtime/ai-strings.js";
import {
  attr,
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

/** The events `<wui-working-status>` and its parts dispatch. */
export interface WuiWorkingStatusEventMap extends HTMLElementEventMap {}

/** WorkingStatus's plan, compiled: its parts, its models and its controller. */
const family: Family = {
  t: "working-status",
  root: {
    n: "WorkingStatus",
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
          el(x, pl, "2", { m: ["span", "indicator"] }, (node: Element) => {
            w(x, node, x.c.getIndicatorProps?.(), []);
          });
          el(
            x,
            pl,
            "3",
            { m: ["span", "status"] },
            (node: Element) => {
              w(x, node, x.c.getStatusProps?.(), [], {
                d: {
                  "aria-label": attr(x, "aria-label"),
                  "aria-labelledby": attr(x, "aria-labelledby"),
                  "aria-describedby": attr(x, "aria-describedby"),
                },
              });
            },
            (pl: Place) => {
              text(x, pl, "4", x.c.isActive?.() ? x.c.getState?.().label : "");
            },
          );
          if (!((x.c.getElapsedText?.() as unknown) === "")) {
            el(
              x,
              pl,
              "6",
              { m: ["span", "elapsed"] },
              (node: Element) => {
                w(x, node, x.c.getElapsedProps?.(), []);
              },
              (pl: Place) => {
                text(x, pl, "7", x.c.getElapsedText?.());
              },
            );
          } else {
            hide(x, [["span", "elapsed"]]);
          }
        },
      );
    },
    p: {
      label: [2],
      active: [1, true],
      startedAt: [4],
      showElapsed: [1, false],
      remindEvery: [4, 10000],
      minLabelInterval: [4, 2000],
    },
    b: [
      [syncs, [["syncLabel", (x: X) => x.p("label")]]],
      [active, { w: (x: X) => x.p("active"), a: "start", z: "stop" }],
    ],
  },
  k: ["elapsed", "indicator", "root", "status"],
  ctl: (x: X) =>
    createWorkingStatusController({
      label: () => x.p("label"),
      active: () => x.p("active"),
      startedAt: () => x.p("startedAt"),
      showElapsed: () => x.p("showElapsed"),
      remindEvery: () => x.p("remindEvery"),
      minLabelInterval: x.p("minLabelInterval"),
      strings: () => aiStringsFor(x.s.h),
      locale: () => locale(x.s.h),
      announcer: announcer(x),
      reducedMotion: () => reducedMotion(),
    } as never),
  cb: binding,
  names: ["aria-describedby", "aria-label", "aria-labelledby"],
};

/**
 * `<wui-working-status>`: WorkingStatus, upgraded in place from the HTML a consumer writes (see
 * the README's reference).
 */
export class WuiWorkingStatusElement extends WuiElement<WuiWorkingStatusEventMap> {
  static override readonly family: Family = family;

  /** What it is doing. */
  declare label: string | undefined;

  declare active: boolean;

  /** When the work started, in epoch milliseconds: the elapsed count starts there. */
  declare startedAt: number | undefined;

  /** Whether the elapsed seconds show. */
  declare showElapsed: boolean;

  /** Milliseconds of silence after which "Still working" is said; `0`: never. */
  declare remindEvery: number;

  /** The least time, in milliseconds, between two labels shown. */
  declare minLabelInterval: number;
}

/** Registers `<wui-working-status>`; safe to call more than once. */
export function defineWorkingStatus(): void {
  define("wui-working-status", WuiWorkingStatusElement);
}

declare global {
  interface HTMLElementTagNameMap {
    "wui-working-status": WuiWorkingStatusElement;
  }
}
