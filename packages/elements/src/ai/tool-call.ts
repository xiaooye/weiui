// Generated from packages/core/src/blueprint/components/ai/tool-call.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated ba16fd422da844f8
import { createToolCallController, type ToolCallStatus } from "@weiui/core/ai";
import { announcer } from "../runtime/ai.js";
import { aiStringsFor } from "../runtime/ai-strings.js";
import { checks } from "../runtime/checks.js";
import {
  type Dyn,
  define,
  type Family,
  type Place,
  WuiElement,
  w,
  type X,
} from "../runtime/element.js";
import { binding, ch, ov } from "../runtime/models.js";
import { part } from "../runtime/nest.js";
import { discover } from "../runtime/parts.js";
import { locale, reducedMotion } from "../runtime/provided.js";
import { el, hide, lit, slot, slotted, text, wrote } from "../runtime/render.js";
import { syncs } from "../runtime/syncs.js";

/** The events `<wui-tool-call>` and its parts dispatch. */
export interface WuiToolCallEventMap extends HTMLElementEventMap {
  /** The open a user asked for. Cancelable: preventing it keeps the open as it was. */
  "open-change": CustomEvent<boolean>;
}

/** ToolCall's plan, compiled: its parts, its models and its controller. */
const family: Family = {
  t: "tool-call",
  root: {
    n: "ToolCall",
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
            part(x, pl, "3", "button", "trigger", {});
            part(x, pl, "4", "div", "content", {});
            if (slotted(x, "approval") || wrote(x, "approval")) {
              part(x, pl, "6", "div", "approval", {}, (pl: Place) => {
                slot(x, pl, "approval");
              });
            } else {
            }
          });
        },
      );
    },
    p: {
      id: [2],
      name: [2],
      title: [2],
      status: [2],
      input: [16],
      inputSummary: [2],
      output: [16],
      error: [2],
      defaultOpen: [1, false, undefined, "open"],
      maxChars: [4, 20000],
      formatValue: [16],
    },
    b: [[syncs, [["syncStatus", (x: X) => x.p("status")]]]],
    sl: { default: [["div", "root", 1]], approval: [["div", "root", 1]] },
  },
  parts: {
    trigger: {
      n: "ToolCallTrigger",
      r: (x: X, pl: Place) => {
        el(
          x,
          pl,
          "8",
          { m: ["button", "trigger", 1] },
          (node: Element) => {
            w(x, node, x.c.getTriggerProps?.(), []);
          },
          (pl: Place) => {
            slot(x, pl, "default", (pl: Place) => {
              el(
                x,
                pl,
                "10",
                { m: ["span", "name"] },
                (node: Element) => {
                  w(x, node, x.c.getNameProps?.(), []);
                },
                (pl: Place) => {
                  text(x, pl, "11", x.c.getName?.());
                },
              );
              if (!((x.c.getSummary?.() as unknown) === "")) {
                lit(x, pl, "13", " ");
                el(
                  x,
                  pl,
                  "14",
                  { m: ["span", "summary"] },
                  (node: Element) => {
                    w(x, node, x.c.getSummaryProps?.(), []);
                  },
                  (pl: Place) => {
                    text(x, pl, "15", x.c.getSummary?.());
                  },
                );
              } else {
                hide(x, [["span", "summary"]]);
              }
              lit(x, pl, "16", " ", 1);
              part(x, pl, "17", "span", "status", {});
            });
          },
        );
      },
      b: [[checks, { c: { name: "ToolCallTrigger", visible: "ToolCallTrigger" } }]],
      sl: { default: [["button", "trigger", 1]] },
      pe: [
        ["span", "name"],
        ["span", "summary"],
      ],
    },
    status: {
      n: "ToolCallStatus",
      r: (x: X, pl: Place) => {
        el(
          x,
          pl,
          "18",
          { m: ["span", "status", 1] },
          (node: Element) => {
            w(x, node, x.c.getStatusProps?.(), []);
          },
          (pl: Place) => {
            el(x, pl, "19", { m: ["span", "statusIcon"] }, (node: Element) => {
              w(x, node, x.c.getStatusIconProps?.(), []);
            });
            text(x, pl, "20", x.c.getStatusText?.());
          },
        );
      },
    },
    content: {
      n: "ToolCallContent",
      r: (x: X, pl: Place) => {
        el(
          x,
          pl,
          "21",
          { m: ["div", "content", 1] },
          (node: Element) => {
            w(x, node, x.c.getContentProps?.(), []);
          },
          (pl: Place) => {
            slot(x, pl, "default", (pl: Place) => {
              part(x, pl, "23", "section", "input", {});
              part(x, pl, "24", "section", "output", {});
            });
            if (
              !((x.c.getShowAllProps?.() as unknown as Dyn)?.attributes as unknown as Dyn)?.hidden
            ) {
              el(
                x,
                pl,
                "26",
                { m: ["p", "truncated"] },
                (node: Element) => {
                  w(x, node, x.c.getTruncatedProps?.(), []);
                },
                (pl: Place) => {
                  text(x, pl, "27", x.c.getTruncatedText?.());
                },
              );
              el(
                x,
                pl,
                "28",
                { m: ["button", "showAll"] },
                (node: Element) => {
                  w(x, node, x.c.getShowAllProps?.(), []);
                },
                (pl: Place) => {
                  text(x, pl, "29", x.c.getShowAllLabel?.());
                },
              );
            } else {
              hide(x, [
                ["p", "truncated"],
                ["button", "showAll"],
              ]);
            }
          },
        );
      },
      when: (x: X) => x.c.isOpen?.(),
      sl: { default: [["div", "content", 1]] },
      pe: [
        ["p", "truncated"],
        ["button", "showAll"],
      ],
    },
    input: {
      n: "ToolCallInput",
      r: (x: X, pl: Place) => {
        el(
          x,
          pl,
          "30",
          { m: ["section", "input", 1] },
          (node: Element) => {
            w(x, node, x.c.getInputProps?.(), []);
          },
          (pl: Place) => {
            el(
              x,
              pl,
              "31",
              {
                t: (x: X) => `h${x.p("headingLevel") ?? ""}`,
                m: ["h{headingLevel}", "inputLabel"],
              },
              (node: Element) => {
                w(x, node, x.c.getInputLabelProps?.(), []);
              },
              (pl: Place) => {
                text(x, pl, "32", x.c.getInputLabel?.());
              },
            );
            el(
              x,
              pl,
              "33",
              { m: ["pre", "inputValue"] },
              (node: Element) => {
                w(x, node, x.c.getInputValueProps?.(), []);
              },
              (pl: Place) => {
                text(x, pl, "34", (x.c.getInputText?.() as unknown as Dyn)?.text);
              },
            );
          },
        );
      },
      p: { headingLevel: [4, 4] },
      when: (x: X) => x.c.getInputText?.() !== undefined,
    },
    output: {
      n: "ToolCallOutput",
      r: (x: X, pl: Place) => {
        el(
          x,
          pl,
          "35",
          { m: ["section", "output", 1] },
          (node: Element) => {
            w(x, node, x.c.getOutputProps?.(), []);
          },
          (pl: Place) => {
            el(
              x,
              pl,
              "36",
              {
                t: (x: X) => `h${x.p("headingLevel") ?? ""}`,
                m: ["h{headingLevel}", "outputLabel"],
              },
              (node: Element) => {
                w(x, node, x.c.getOutputLabelProps?.(), []);
              },
              (pl: Place) => {
                text(x, pl, "37", x.c.getOutputLabel?.());
              },
            );
            el(
              x,
              pl,
              "38",
              { m: ["pre", "outputValue"] },
              (node: Element) => {
                w(x, node, x.c.getOutputValueProps?.(), []);
              },
              (pl: Place) => {
                text(x, pl, "39", (x.c.getOutputText?.() as unknown as Dyn)?.text);
              },
            );
          },
        );
      },
      p: { headingLevel: [4, 4] },
      when: (x: X) => x.c.getOutputText?.() !== undefined,
    },
    approval: {
      n: "ToolCallApproval",
      r: (x: X, pl: Place) => {
        el(
          x,
          pl,
          "40",
          { m: ["div", "approval", 1] },
          (node: Element) => {
            w(x, node, x.c.getApprovalProps?.(), []);
          },
          (pl: Place) => {
            slot(x, pl, "default", undefined, 1);
          },
        );
      },
      when: (x: X) => x.c.needsApproval?.(),
      sl: { default: [["div", "approval", 1]] },
    },
  },
  k: [
    "approval",
    "content",
    "input",
    "inputLabel",
    "inputValue",
    "name",
    "output",
    "outputLabel",
    "outputValue",
    "root",
    "showAll",
    "status",
    "statusIcon",
    "summary",
    "trigger",
    "truncated",
  ],
  al: { title: "toolCallTitle" },
  models: { open: [1, "open-change", (x: X) => x.c.getState?.().open, "defaultOpen"] },
  ctl: (x: X) =>
    createToolCallController({
      id: x.s.id(),
      name: () => x.p("name"),
      title: () => x.p("title"),
      status: () => x.p("status"),
      input: () => x.p("input"),
      inputSummary: () => x.p("inputSummary"),
      output: () => x.p("output"),
      error: () => x.p("error"),
      open: () => ov(x.s, "open"),
      defaultOpen: x.p("defaultOpen"),
      onOpenChange: (v: unknown) => ch(x.s, undefined, "open", v),
      maxChars: () => x.p("maxChars"),
      get formatValue() {
        return x.p("formatValue");
      },
      closedContent: "unmounted",
      strings: () => aiStringsFor(x.s.h),
      locale: () => locale(x.s.h),
      announcer: announcer(x),
      reducedMotion: () => reducedMotion(),
    } as never),
  pd: discover,
  cb: binding,
};

/**
 * `<wui-tool-call>`: ToolCall, upgraded in place from the HTML a consumer writes (see the
 * README's reference).
 */
export class WuiToolCallElement extends WuiElement<WuiToolCallEventMap> {
  static override readonly family: Family = family;

  /** The tool's machine name. */
  declare name: string;

  /** Its human name, shown instead of `name`. */
  declare toolCallTitle: string | undefined;

  declare status: ToolCallStatus;

  /** The arguments: untrusted, shown as text. */
  declare input: unknown | undefined;

  /** A one-line summary of `input`; derived from it when absent. */
  declare inputSummary: string | undefined;

  /** The result: untrusted, shown as text. */
  declare output: unknown | undefined;

  /** What went wrong, for a failed call. */
  declare error: string | undefined;

  /** Characters of input or output shown before "Show all". */
  declare maxChars: number;

  /** How a value becomes text. */
  declare formatValue: ((value: unknown) => string) | undefined;

  /**
   * The open now: setting it changes it without an event. Its attribute `open` is where it starts
   * (the open at first, while it holds its own state).
   */
  declare open: boolean;
}

/** Registers `<wui-tool-call>`; safe to call more than once. */
export function defineToolCall(): void {
  define("wui-tool-call", WuiToolCallElement);
}

declare global {
  interface HTMLElementTagNameMap {
    "wui-tool-call": WuiToolCallElement;
  }
}
