// Generated from packages/core/src/blueprint/components/ai/prompt-suggestions.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated 088892ff5b04b94a
import type { CollectionItem } from "@weiui/core";
import { createPromptSuggestionsController, type PromptSuggestionAction } from "@weiui/core/ai";
import { announcer } from "../runtime/ai.js";
import { aiStringsFor } from "../runtime/ai-strings.js";
import { checks } from "../runtime/checks.js";
import { ctx } from "../runtime/context.js";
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
import { el, list, slot, text } from "../runtime/render.js";

/** The events `<wui-prompt-suggestions>` and its parts dispatch. */
export interface WuiPromptSuggestionsEventMap extends Omit<HTMLElementEventMap, "select"> {
  /**
   * PromptSuggestions's `select`, dispatched on its element; it bubbles. The detail is what Core
   * reports with it.
   */
  select: CustomEvent<unknown>;
}

/** PromptSuggestions's plan, compiled: its parts, its models and its controller. */
const family: Family = {
  t: "prompt-suggestions",
  root: {
    n: "PromptSuggestions",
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
          slot(x, pl, "default", (pl: Place) => {
            const each1 = (x: X, pl: Place, k: string, of: unknown): void => {
              for (const [i1, v] of list(of).entries()) {
                const x1 = x.at(
                  new Map<string, unknown>([...(x.i ?? []), ["entry", v], ["at", i1]]),
                );
                const k1 = JSON.stringify((it(x1, "entry") as unknown as Dyn)?.value);
                part(x1, pl, `${k}.${k1}.4`, "button", "item", { index: it(x1, "at") });
              }
            };
            each1(x, pl, "3", x.c.getItems?.());
          });
        },
      );
    },
    p: { id: [2], items: [88], action: [2, "fill"], label: [2] },
    sl: { default: [["div", "root", 1]] },
  },
  parts: {
    item: {
      n: "PromptSuggestion",
      r: (x: X, pl: Place) => {
        el(
          x,
          pl,
          "5",
          { m: ["button", "item", 1] },
          (node: Element) => {
            w(x, node, x.c.getItemProps?.(x.p("index")), []);
          },
          (pl: Place) => {
            slot(x, pl, "default", (pl: Place) => {
              text(x, pl, "7", (x.c.getItem?.(x.p("index")) as unknown as Dyn)?.label);
            });
          },
        );
      },
      p: { index: [4] },
      b: [[checks, { c: { name: "PromptSuggestion", visible: "PromptSuggestion" } }]],
      sl: { default: [["button", "item", 1]] },
    },
  },
  k: ["item", "root"],
  ctl: (x: X) =>
    createPromptSuggestionsController({
      id: x.s.id(),
      items: () => x.p("items"),
      action: () => x.p("action"),
      label: () => x.p("label"),
      get onSelect() {
        return ls(x, "select") ? (d?: unknown) => x.emit("select", d) : undefined;
      },
      prompt: () => ctx(x, "wui-prompt-input"),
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
 * `<wui-prompt-suggestions>`: PromptSuggestions, upgraded in place from the HTML a consumer
 * writes (see the README's reference).
 */
export class WuiPromptSuggestionsElement extends WuiElement<WuiPromptSuggestionsEventMap> {
  static override readonly family: Family = family;

  declare items: readonly CollectionItem[];

  declare action: PromptSuggestionAction;

  /** The group's accessible name. */
  declare label: string | undefined;
}

/** Registers `<wui-prompt-suggestions>`; safe to call more than once. */
export function definePromptSuggestions(): void {
  define("wui-prompt-suggestions", WuiPromptSuggestionsElement);
}

declare global {
  interface HTMLElementTagNameMap {
    "wui-prompt-suggestions": WuiPromptSuggestionsElement;
  }
}
