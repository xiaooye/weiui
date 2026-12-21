// Generated from packages/core/src/blueprint/components/stepper.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated 5c6f326e90d6eca2
import type { StepperOrientation } from "@weiui/core";
import { createStepperController } from "@weiui/core/controllers";
import { number } from "./runtime/collect.js";
import {
  type Dyn,
  define,
  type Family,
  type Place,
  type State,
  WuiElement,
  w,
  type X,
} from "./runtime/element.js";
import { math } from "./runtime/expr.js";
import { hear, ls } from "./runtime/listens.js";
import { binding, ch, ov } from "./runtime/models.js";
import { discover } from "./runtime/parts.js";
import { el, lit, slot, slotted, text, unslot } from "./runtime/render.js";

/** The events `<wui-step>` and its parts dispatch. */
export interface WuiStepEventMap extends HTMLElementEventMap {
  /** The activeStep a user asked for. Cancelable: preventing it keeps the activeStep as it was. */
  "active-step-change": CustomEvent<number>;
}

/** Step's plan, compiled: its parts, its models and its controller. */
const family: Family = {
  t: "stepper",
  root: {
    n: "Stepper",
    r: (x: X, pl: Place) => {
      el(
        x,
        pl,
        "1",
        { m: ["div", "root", 1] },
        (node: Element) => {
          w(x, node, x.c.getRootProps?.(), [
            "wui-stepper",
            (x.p("orientation") as unknown) === "vertical" ? "wui-stepper--vertical" : undefined,
          ]);
        },
        (pl: Place) => {
          slot(x, pl, "default", undefined, 1);
        },
      );
    },
    p: {
      id: [2],
      defaultActiveStep: [4, 0, undefined, "activeStep"],
      orientation: [2, "horizontal"],
    },
    sl: { default: [["div", "root", 1]] },
  },
  parts: {
    step: {
      n: "Step",
      r: (x: X, pl: Place) => {
        el(
          x,
          pl,
          "3",
          { m: ["div", "step", 1] },
          (node: Element) => {
            w(x, node, x.c.getStepProps?.(x.p("index") ?? x.n.i, x.p("error")), ["wui-step"]);
          },
          (pl: Place) => {
            el(
              x,
              pl,
              "4",
              { m: ["div"], sl: ["errorIcon", "completedIcon", "icon"] },
              (node: Element) => {
                w(x, node, undefined, ["wui-step__indicator"]);
              },
              (pl: Place) => {
                if (x.p("error")) {
                  slot(x, pl, "errorIcon", (pl: Place) => {
                    lit(x, pl, "7", "!", 1);
                  });
                  unslot(x, ["completedIcon", "icon"]);
                } else {
                  if (
                    (x.c.getStepState?.(x.p("index") ?? x.n.i, x.p("error")) as unknown as Dyn)
                      ?.completed
                  ) {
                    slot(x, pl, "completedIcon", (pl: Place) => {
                      lit(x, pl, "10", "✓", 1);
                    });
                    unslot(x, ["icon"]);
                  } else {
                    slot(x, pl, "icon", (pl: Place) => {
                      text(x, pl, "12", math("+", x.p("index") ?? x.n.i, 1));
                    });
                    unslot(x, ["completedIcon"]);
                  }
                  unslot(x, ["errorIcon"]);
                }
              },
            );
            el(
              x,
              pl,
              "13",
              { m: ["div"], sl: ["label", "description"] },
              undefined,
              (pl: Place) => {
                el(
                  x,
                  pl,
                  "14",
                  { m: ["div"], sl: ["label"] },
                  (node: Element) => {
                    w(x, node, undefined, ["wui-step__label"]);
                  },
                  (pl: Place) => {
                    slot(x, pl, "label", (pl: Place) => {
                      text(x, pl, "16", x.p("label"));
                    });
                  },
                );
                if (x.p("description") || slotted(x, "description")) {
                  el(
                    x,
                    pl,
                    "18",
                    { m: ["div"], sl: ["description"] },
                    (node: Element) => {
                      w(x, node, undefined, ["wui-step__description"]);
                    },
                    (pl: Place) => {
                      slot(x, pl, "description", (pl: Place) => {
                        text(x, pl, "20", x.p("description"));
                      });
                    },
                  );
                } else {
                }
              },
            );
            slot(x, pl, "default", undefined, 1);
          },
        );
      },
      p: { index: [4], label: [2], description: [2], error: [1, false] },
      sl: {
        errorIcon: [["div", "step", 1]],
        completedIcon: [["div", "step", 1]],
        icon: [["div", "step", 1]],
        label: [["div", "step", 1]],
        description: [["div", "step", 1]],
        default: [["div", "step", 1]],
      },
    },
    separator: {
      n: "StepSeparator",
      r: (x: X, pl: Place) => {
        el(x, pl, "22", { m: ["div", "separator", 1] }, (node: Element) => {
          w(x, node, x.c.getSeparatorProps?.(x.p("index") ?? x.n.i), ["wui-step__separator"]);
        });
      },
      p: { index: [4] },
    },
  },
  k: ["root", "separator", "step"],
  models: {
    activeStep: [4, "active-step-change", (x: X) => x.c.getActiveStep?.(), "defaultActiveStep"],
  },
  ctl: (x: X) =>
    createStepperController({
      id: x.s.id(),
      activeStep: () => ov(x.s, "activeStep"),
      defaultActiveStep: x.p("defaultActiveStep"),
      onActiveStepChange: (v: unknown) => ch(x.s, undefined, "activeStep", v),
      orientation: () => x.p("orientation"),
      clickable: () => ls(x, "active-step-change"),
    } as never),
  pre: (s: State) => {
    number(s, "Stepper", ["Step"]);
    number(s, "Stepper", ["StepSeparator"]);
  },
  pd: discover,
  cb: binding,
  h: hear,
};

/**
 * `<wui-step>`: Step, upgraded in place from the HTML a consumer writes (see the README's
 * reference).
 */
export class WuiStepElement extends WuiElement<WuiStepEventMap> {
  static override readonly family: Family = family;

  declare orientation: StepperOrientation;

  /**
   * The activeStep now: setting it changes it without an event. Its attribute `active-step` is
   * where it starts (the activeStep at first, while it holds its own state).
   */
  declare activeStep: number;
}

/** Registers `<wui-step>`; safe to call more than once. */
export function defineStep(): void {
  define("wui-step", WuiStepElement);
}

declare global {
  interface HTMLElementTagNameMap {
    "wui-step": WuiStepElement;
  }
}
