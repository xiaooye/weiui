// Generated from packages/core/src/blueprint/components/toaster.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated ee850dec0a742705
import { type ToastPosition, toastStrings } from "@weiui/core";
import { createToasterController } from "@weiui/core/controllers";
import {
  type Dyn,
  define,
  type Family,
  type Place,
  WuiElement,
  w,
  type X,
} from "./runtime/element.js";
import { hosted } from "./runtime/hosted.js";
import { it } from "./runtime/item.js";
import { binding } from "./runtime/models.js";
import { nest } from "./runtime/nest.js";
import { locale } from "./runtime/provided.js";
import { el, list, text } from "./runtime/render.js";
import { defineToast } from "./toast.js";

/** The events `<wui-toaster>` and its parts dispatch. */
export interface WuiToasterEventMap extends HTMLElementEventMap {}

/** Toaster's plan, compiled: its parts, its models and its controller. */
const family: Family = {
  t: "toast",
  root: {
    n: "Toaster",
    r: (x: X, pl: Place) => {
      hosted(
        x,
        pl,
        "1",
        { m: ["div", "viewport", 1] },
        (node: Element) => {
          w(x, node, x.c.getViewportProps?.(), [
            "wui-toaster",
            x.p("position") === undefined || x.p("position") === null
              ? undefined
              : `wui-toaster--${x.p("position")}`,
          ]);
        },
        (pl: Place) => {
          el(
            x,
            pl,
            "2",
            { m: ["div", "announcer"] },
            (node: Element) => {
              w(x, node, x.c.getAnnouncerProps?.(), ["wui-sr-only"]);
            },
            (pl: Place) => {
              text(x, pl, "3", x.c.getState?.().announcement);
            },
          );
          const each1 = (x: X, pl: Place, k: string, of: unknown): void => {
            for (const v of list(of)) {
              const x1 = x.at(new Map<string, unknown>([...(x.i ?? []), ["toast", v]]));
              const k1 = JSON.stringify((it(x1, "toast") as unknown as Dyn)?.id);
              nest(
                x1,
                pl,
                `${k}.${k1}.5`,
                "wui-toast",
                {
                  title: (it(x1, "toast") as unknown as Dyn)?.title,
                  description: (it(x1, "toast") as unknown as Dyn)?.description,
                  variant: (it(x1, "toast") as unknown as Dyn)?.variant,
                  duration: (it(x1, "toast") as unknown as Dyn)?.duration,
                  actionLabel: ((it(x1, "toast") as unknown as Dyn)?.action as unknown as Dyn)
                    ?.label,
                  index: (
                    x1.c.getPlacement?.((it(x1, "toast") as unknown as Dyn)?.id) as unknown as Dyn
                  )?.index,
                  total: (
                    x1.c.getPlacement?.((it(x1, "toast") as unknown as Dyn)?.id) as unknown as Dyn
                  )?.total,
                  expanded: (
                    x1.c.getPlacement?.((it(x1, "toast") as unknown as Dyn)?.id) as unknown as Dyn
                  )?.expanded,
                },
                {
                  dismiss: (v: unknown) =>
                    (
                      x1.c.dismissalOf?.((it(x1, "toast") as unknown as Dyn)?.id) as
                        | ((v: unknown) => unknown)
                        | undefined
                    )?.(v),
                  action: (v: unknown) =>
                    (
                      ((it(x1, "toast") as unknown as Dyn)?.action as unknown as Dyn)?.onClick as
                        | ((v: unknown) => unknown)
                        | undefined
                    )?.(v),
                },
              );
            }
          };
          each1(x, pl, "4", x.c.getToasts?.());
        },
      );
    },
    p: { position: [2, "bottom-right"] },
  },
  k: ["announcer", "viewport"],
  ctl: (x: X) =>
    createToasterController({
      position: () => x.p("position"),
      strings: () => toastStrings,
      locale: () => locale(x.s.h),
    } as never),
  cb: binding,
};

/**
 * `<wui-toaster>`: Toaster, upgraded in place from the HTML a consumer writes (see the README's
 * reference).
 */
export class WuiToasterElement extends WuiElement<WuiToasterEventMap> {
  static override readonly family: Family = family;

  declare position: ToastPosition;
}

/** Registers `<wui-toaster>`; safe to call more than once. */
export function defineToaster(): void {
  define("wui-toaster", WuiToasterElement);
  defineToast();
}

declare global {
  interface HTMLElementTagNameMap {
    "wui-toaster": WuiToasterElement;
  }
}
