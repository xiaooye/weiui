// Generated from packages/core/src/blueprint/components/ai/prompt-trigger.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated de9ec69424b3a7b6
import {
  type CaretMeasure,
  createPromptTriggerController,
  type PromptTriggerDefinition,
  type PromptTriggerItem,
} from "@weiui/core/ai";
import { announcer } from "../runtime/ai.js";
import { aiStringsFor } from "../runtime/ai-strings.js";
import { effects } from "../runtime/effects.js";
import {
  type Dyn,
  define,
  type Family,
  type Place,
  WuiElement,
  w,
  type X,
} from "../runtime/element.js";
import { it } from "../runtime/item.js";
import { hear, ls } from "../runtime/listens.js";
import { binding } from "../runtime/models.js";
import { part } from "../runtime/nest.js";
import { discover } from "../runtime/parts.js";
import { locale, reducedMotion } from "../runtime/provided.js";
import { el, hide, list, slot, slotted, text, wrote } from "../runtime/render.js";

/** The events `<wui-prompt-trigger>` and its parts dispatch. */
export interface WuiPromptTriggerEventMap extends HTMLElementEventMap {
  /**
   * PromptTrigger's `queryChange`, dispatched on its element; it bubbles. The detail is what Core
   * reports with it.
   */
  queryChange: CustomEvent<unknown>;
}

/** PromptTrigger's plan, compiled: its parts, its models and its controller. */
const family: Family = {
  t: "prompt-trigger",
  root: {
    n: "PromptTrigger",
    r: (x: X, pl: Place) => {
      slot(x, pl, "default", undefined, 1);
    },
    p: { id: [2], triggers: [88], onSelect: [16], loop: [1, true], measureCaret: [16] },
    b: [[effects, [{ f: (x: X) => x.p("triggers"), run: (x: X) => x.c.syncResults?.() }]]],
    sl: { default: [] },
  },
  parts: {
    popup: {
      n: "PromptTriggerPopup",
      r: (x: X, pl: Place) => {
        el(
          x,
          pl,
          "2",
          { m: ["div", "popup", 1] },
          (node: Element) => {
            w(x, node, x.c.getPopupProps?.(), []);
          },
          (pl: Place) => {
            slot(x, pl, "default", (pl: Place) => {
              el(
                x,
                pl,
                "4",
                { m: ["div", "listbox"], sl: ["item"] },
                (node: Element) => {
                  w(x, node, x.c.getListboxProps?.(), []);
                },
                (pl: Place) => {
                  const each1 = (x: X, pl: Place, k: string, of: unknown): void => {
                    for (const [i1, v] of list(of).entries()) {
                      const x1 = x.at(
                        new Map<string, unknown>([...(x.i ?? []), ["entry", v], ["at", i1]]),
                      );
                      const k1 = JSON.stringify((it(x1, "entry") as unknown as Dyn)?.value);
                      if (slotted(x1, "item") || wrote(x1, "item")) {
                        part(x1, pl, `${k}.${k1}.7`, "div", "item", { index: it(x1, "at") });
                      } else {
                        part(x1, pl, `${k}.${k1}.9`, "div", "item", { index: it(x1, "at") });
                      }
                    }
                  };
                  each1(x, pl, "5", x.c.getItems?.());
                },
              );
              part(x, pl, "10", "div", "status", {});
            });
          },
        );
      },
      rf: [["popup", 0]],
      b: [
        [
          effects,
          [
            {
              f: (x: X) => [x.c.getState?.().kind, x.c.getState?.().query, x.c.getState?.().start],
              run: (x: X) => x.c.placeAt?.(x.n.o),
            },
          ],
        ],
      ],
      when: (x: X) => x.c.getState?.().open,
      sl: {
        default: [["div", "popup", 1]],
        item: [
          ["div", "listbox"],
          ["div", "popup", 1],
        ],
      },
      pe: [["div", "listbox"]],
    },
    item: {
      n: "PromptTriggerItem",
      r: (x: X, pl: Place) => {
        el(
          x,
          pl,
          "11",
          { m: ["div", "item", 1] },
          (node: Element) => {
            w(x, node, x.c.getItemProps?.(x.p("index")), []);
          },
          (pl: Place) => {
            slot(x, pl, "default", (pl: Place) => {
              el(
                x,
                pl,
                "13",
                { m: ["span", "itemLabel"] },
                (node: Element) => {
                  w(x, node, x.c.getItemLabelProps?.(x.p("index")), []);
                },
                (pl: Place) => {
                  text(x, pl, "14", (x.c.getItem?.(x.p("index")) as unknown as Dyn)?.label);
                },
              );
              if ((x.c.getItem?.(x.p("index")) as unknown as Dyn)?.description) {
                el(
                  x,
                  pl,
                  "16",
                  { m: ["span", "itemDescription"] },
                  (node: Element) => {
                    w(x, node, x.c.getItemDescriptionProps?.(x.p("index")), []);
                  },
                  (pl: Place) => {
                    text(x, pl, "17", (x.c.getItem?.(x.p("index")) as unknown as Dyn)?.description);
                  },
                );
              } else {
                hide(x, [["span", "itemDescription"]]);
              }
            });
          },
        );
      },
      p: { index: [4] },
      sl: { default: [["div", "item", 1]] },
      pe: [
        ["span", "itemLabel"],
        ["span", "itemDescription"],
      ],
    },
    status: {
      n: "PromptTriggerEmpty",
      r: (x: X, pl: Place) => {
        el(
          x,
          pl,
          "18",
          { m: ["div", "status", 1] },
          (node: Element) => {
            w(x, node, x.c.getStatusProps?.(), []);
          },
          (pl: Place) => {
            slot(x, pl, "default", (pl: Place) => {
              text(x, pl, "20", x.c.getStatusText?.());
            });
          },
        );
      },
      sl: { default: [["div", "status", 1]] },
    },
  },
  k: ["item", "itemDescription", "itemLabel", "listbox", "popup", "status"],
  ctl: (x: X) =>
    createPromptTriggerController({
      id: x.s.id(),
      triggers: () => x.p("triggers"),
      get onQueryChange() {
        return ls(x, "queryChange") ? (d?: unknown) => x.emit("queryChange", d) : undefined;
      },
      get onSelect() {
        return x.p("onSelect");
      },
      loop: () => x.p("loop"),
      closedContent: "unmounted",
      get measureCaret() {
        return x.p("measureCaret");
      },
      strings: () => aiStringsFor(x.s.h),
      locale: () => locale(x.s.h),
      announcer: announcer(x),
      reducedMotion: () => reducedMotion(),
    } as never),
  pd: discover,
  cb: binding,
  h: hear,
};

/**
 * `<wui-prompt-trigger>`: PromptTrigger, upgraded in place from the HTML a consumer writes (see
 * the README's reference).
 */
export class WuiPromptTriggerElement extends WuiElement<WuiPromptTriggerEventMap> {
  static override readonly family: Family = family;

  declare triggers: readonly PromptTriggerDefinition[];

  /** An item was chosen. `false` skips the insertion: a command that runs at once. */
  declare onSelect: ((kind: string, item: PromptTriggerItem) => unknown) | undefined;

  /** The arrow keys wrap around the list. */
  declare loop: boolean;

  /** Where the caret is drawn, for `placeAt`. */
  declare measureCaret: CaretMeasure | undefined;
}

/** Registers `<wui-prompt-trigger>`; safe to call more than once. */
export function definePromptTrigger(): void {
  define("wui-prompt-trigger", WuiPromptTriggerElement);
}

declare global {
  interface HTMLElementTagNameMap {
    "wui-prompt-trigger": WuiPromptTriggerElement;
  }
}
