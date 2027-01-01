// Generated from packages/core/src/blueprint/components/ai/confirmation.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated a2f3aa72888b0a11
import { focusPart } from "@weiui/core";
import { type ConfirmationStatus, createConfirmationController } from "@weiui/core/ai";
import { announcer } from "../runtime/ai.js";
import { aiStringsFor } from "../runtime/ai-strings.js";
import { checks } from "../runtime/checks.js";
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
import { focus } from "../runtime/focus.js";
import { hear, ls } from "../runtime/listens.js";
import { binding } from "../runtime/models.js";
import { part } from "../runtime/nest.js";
import { discover } from "../runtime/parts.js";
import { locale, reducedMotion } from "../runtime/provided.js";
import { el, hide, slot, slotted, text, wrote } from "../runtime/render.js";

/** The events `<wui-confirmation>` and its parts dispatch. */
export interface WuiConfirmationEventMap extends HTMLElementEventMap {
  /**
   * Confirmation's `approve`, dispatched on its element; it bubbles. The detail is what Core
   * reports with it.
   */
  approve: CustomEvent<unknown>;
  /**
   * Confirmation's `deny`, dispatched on its element; it bubbles. The detail is what Core reports
   * with it.
   */
  deny: CustomEvent<unknown>;
  /**
   * Confirmation's `edit`, dispatched on its element; it bubbles. The detail is what Core reports
   * with it.
   */
  edit: CustomEvent<unknown>;
}

/** Confirmation's plan, compiled: its parts, its models and its controller. */
const family: Family = {
  t: "confirmation",
  root: {
    n: "Confirmation",
    r: (x: X, pl: Place) => {
      el(
        x,
        pl,
        "1",
        { m: ["div", "root", 1] },
        (node: Element) => {
          w(x, node, x.c.getRootProps?.(), [], {
            a: { "data-variant": (x.p("variant") as unknown) === "bare" ? "bare" : undefined },
          });
        },
        (pl: Place) => {
          slot(x, pl, "default", (pl: Place) => {
            part(x, pl, "3", `h${3}`, "title", {});
            part(x, pl, "4", "p", "description", {});
            if (slotted(x, "details") || wrote(x, "details")) {
              part(x, pl, "6", "div", "details", {}, (pl: Place) => {
                slot(x, pl, "details");
              });
            } else {
            }
            part(x, pl, "8", "div", "actions", {});
            part(x, pl, "9", "p", "result", {});
          });
        },
      );
    },
    p: {
      id: [2],
      title: [2],
      description: [2],
      destructive: [1, false],
      status: [2],
      streaming: [1, false],
      approveLabel: [2],
      denyLabel: [2],
      editLabel: [2],
      presentation: [2, "inline"],
      focusOnAppear: [1, false],
      initialFocus: [2, "deny"],
      announce: [1, true],
      variant: [2, "framed"],
    },
    rf: [["root", 0]],
    b: [
      [focus, { t: (x: X) => x.c.isDialog?.() }],
      [
        effects,
        [
          {
            run: (x: X) => {
              x.c.appear?.();
              return x.c.shouldFocusOnAppear?.()
                ? focusPart(
                    x.ref("root") as never,
                    "confirmation" as never,
                    x.c.getInitialFocus?.() as never,
                  )
                : undefined;
            },
          },
          {
            f: (x: X) => x.p("status"),
            run: (x: X) =>
              (x.c.syncStatus?.(x.p("status")) as unknown) === "result"
                ? focusPart(x.ref("root") as never, "confirmation" as never, "result" as never)
                : undefined,
          },
        ],
      ],
      [checks, { c: { overlay: ["Confirmation", "ConfirmationTitle"] } }],
    ],
    sl: { default: [["div", "root", 1]], details: [["div", "root", 1]] },
  },
  parts: {
    title: {
      n: "ConfirmationTitle",
      r: (x: X, pl: Place) => {
        el(
          x,
          pl,
          "10",
          { t: (x: X) => `h${x.p("headingLevel") ?? ""}`, m: ["h{headingLevel}", "title", 1] },
          (node: Element) => {
            w(x, node, x.c.getTitleProps?.(), []);
          },
          (pl: Place) => {
            slot(x, pl, "default", (pl: Place) => {
              text(x, pl, "12", x.s.p(x.s.r, "title"));
            });
          },
        );
      },
      p: { headingLevel: [4, 3] },
      sl: { default: [["h{headingLevel}", "title", 1]] },
    },
    description: {
      n: "ConfirmationDescription",
      r: (x: X, pl: Place) => {
        if (slotted(x, "default") || x.s.p(x.s.r, "description") !== undefined) {
          el(
            x,
            pl,
            "14",
            { m: ["p", "description", 1] },
            (node: Element) => {
              w(x, node, x.c.getDescriptionProps?.(), []);
            },
            (pl: Place) => {
              slot(x, pl, "default", (pl: Place) => {
                text(x, pl, "16", x.s.p(x.s.r, "description"));
              });
            },
          );
        } else {
          hide(x, [["p", "description", 1]]);
        }
        if (!((x.c.getWarningProps?.() as unknown as Dyn)?.attributes as unknown as Dyn)?.hidden) {
          el(
            x,
            pl,
            "18",
            { m: ["p", "warning"] },
            (node: Element) => {
              w(x, node, x.c.getWarningProps?.(), []);
            },
            (pl: Place) => {
              text(x, pl, "19", x.c.getWarningText?.());
            },
          );
        } else {
          hide(x, [["p", "warning"]]);
        }
      },
      fr: 1,
      rf: [["description", 0]],
      sl: { default: [["p", "description", 1]] },
      pe: [["p", "warning"]],
    },
    details: {
      n: "ConfirmationDetails",
      r: (x: X, pl: Place) => {
        el(
          x,
          pl,
          "20",
          { m: ["div", "details", 1] },
          (node: Element) => {
            w(x, node, x.c.getDetailsProps?.(), []);
          },
          (pl: Place) => {
            slot(x, pl, "default", undefined, 1);
          },
        );
      },
      sl: { default: [["div", "details", 1]] },
    },
    actions: {
      n: "ConfirmationActions",
      r: (x: X, pl: Place) => {
        el(
          x,
          pl,
          "22",
          { m: ["div", "actions", 1] },
          (node: Element) => {
            w(x, node, x.c.getActionsProps?.(), []);
          },
          (pl: Place) => {
            slot(x, pl, "default", (pl: Place) => {
              part(x, pl, "24", "button", "deny", {});
              if (x.c.canEdit?.()) {
                part(x, pl, "26", "button", "edit", {});
              } else {
              }
              part(x, pl, "27", "button", "approve", {});
            });
          },
        );
      },
      when: (x: X) =>
        !((x.c.getActionsProps?.() as unknown as Dyn)?.attributes as unknown as Dyn)?.hidden,
      sl: { default: [["div", "actions", 1]] },
    },
    deny: {
      n: "ConfirmationDeny",
      r: (x: X, pl: Place) => {
        el(
          x,
          pl,
          "28",
          { m: ["button", "deny", 1] },
          (node: Element) => {
            w(x, node, x.c.getDenyProps?.(), []);
          },
          (pl: Place) => {
            slot(x, pl, "default", (pl: Place) => {
              text(x, pl, "30", (x.c.getLabels?.() as unknown as Dyn)?.deny);
            });
          },
        );
      },
      b: [[checks, { c: { name: "ConfirmationDeny", visible: "ConfirmationDeny" } }]],
      when: (x: X) => x.c.isPending?.(),
      sl: { default: [["button", "deny", 1]] },
    },
    edit: {
      n: "ConfirmationEdit",
      r: (x: X, pl: Place) => {
        el(
          x,
          pl,
          "31",
          { m: ["button", "edit", 1] },
          (node: Element) => {
            w(x, node, x.c.getEditProps?.(), []);
          },
          (pl: Place) => {
            slot(x, pl, "default", (pl: Place) => {
              text(x, pl, "33", (x.c.getLabels?.() as unknown as Dyn)?.edit);
            });
          },
        );
      },
      b: [[checks, { c: { name: "ConfirmationEdit", visible: "ConfirmationEdit" } }]],
      when: (x: X) => x.c.isPending?.() && x.c.canEdit?.(),
      sl: { default: [["button", "edit", 1]] },
    },
    approve: {
      n: "ConfirmationApprove",
      r: (x: X, pl: Place) => {
        el(
          x,
          pl,
          "34",
          { m: ["button", "approve", 1] },
          (node: Element) => {
            w(x, node, x.c.getApproveProps?.(), []);
          },
          (pl: Place) => {
            slot(x, pl, "default", (pl: Place) => {
              text(x, pl, "36", (x.c.getLabels?.() as unknown as Dyn)?.approve);
            });
          },
        );
      },
      b: [[checks, { c: { name: "ConfirmationApprove", visible: "ConfirmationApprove" } }]],
      when: (x: X) => x.c.isPending?.(),
      sl: { default: [["button", "approve", 1]] },
    },
    editor: {
      n: "ConfirmationEditor",
      r: (x: X, pl: Place) => {
        el(
          x,
          pl,
          "37",
          { m: ["div", "editor", 1] },
          (node: Element) => {
            w(x, node, x.c.getEditorProps?.(), []);
          },
          (pl: Place) => {
            slot(x, pl, "default", undefined, 1);
          },
        );
      },
      when: (x: X) =>
        !((x.c.getEditorProps?.() as unknown as Dyn)?.attributes as unknown as Dyn)?.hidden,
      sl: { default: [["div", "editor", 1]] },
    },
    result: {
      n: "ConfirmationResult",
      r: (x: X, pl: Place) => {
        el(
          x,
          pl,
          "39",
          { m: ["p", "result", 1] },
          (node: Element) => {
            w(x, node, x.c.getResultProps?.(), []);
          },
          (pl: Place) => {
            slot(x, pl, "default", (pl: Place) => {
              text(x, pl, "41", x.c.getResultText?.());
            });
          },
        );
      },
      when: (x: X) =>
        !((x.c.getResultProps?.() as unknown as Dyn)?.attributes as unknown as Dyn)?.hidden,
      sl: { default: [["p", "result", 1]] },
    },
  },
  k: [
    "actions",
    "approve",
    "deny",
    "description",
    "details",
    "edit",
    "editor",
    "result",
    "root",
    "title",
    "warning",
  ],
  al: { title: "confirmationTitle" },
  ctl: (x: X) =>
    createConfirmationController({
      id: x.s.id(),
      title: () => x.p("title"),
      description: () => x.p("description"),
      destructive: () => x.p("destructive"),
      status: () => x.p("status"),
      streaming: () => x.p("streaming"),
      onApprove: (d?: unknown) => x.emit("approve", d),
      onDeny: (d?: unknown) => x.emit("deny", d),
      get onEdit() {
        return ls(x, "edit") ? (d?: unknown) => x.emit("edit", d) : undefined;
      },
      approveLabel: () => x.p("approveLabel"),
      denyLabel: () => x.p("denyLabel"),
      editLabel: () => x.p("editLabel"),
      presentation: () => x.p("presentation"),
      focusOnAppear: () => x.p("focusOnAppear"),
      initialFocus: () => x.p("initialFocus"),
      announce: () => x.p("announce"),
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
 * `<wui-confirmation>`: Confirmation, upgraded in place from the HTML a consumer writes (see the
 * README's reference).
 */
export class WuiConfirmationElement extends WuiElement<WuiConfirmationEventMap> {
  static override readonly family: Family = family;

  declare confirmationTitle: string;

  declare description: string | undefined;

  /** Whether the action cannot be undone: a warning, a danger Approve, Deny always first. */
  declare destructive: boolean;

  /** The owner's: the choice once it has acted on it. */
  declare status: ConfirmationStatus;

  /**
   * Whether the action's arguments are still arriving. Approve does nothing until they are
   * complete: no one approves what they have not seen whole.
   */
  declare streaming: boolean;

  declare approveLabel: string | undefined;

  declare denyLabel: string | undefined;

  declare editLabel: string | undefined;

  declare presentation: "inline" | "dialog";

  /** Whether focus moves to it when it appears; a dialog always takes it. */
  declare focusOnAppear: boolean;

  /** The button focus goes to. "approve" is ignored on a destructive confirmation. */
  declare initialFocus: "deny" | "approve";

  /** Whether it says "Approval needed: …" and the decision. */
  declare announce: boolean;

  /**
   * `framed`: a card of its own, its edge in the color of a warning. `bare`: no edge, ground or
   * padding, where what holds it has them; a dialog is framed always.
   */
  declare variant: "framed" | "bare";
}

/** Registers `<wui-confirmation>`; safe to call more than once. */
export function defineConfirmation(): void {
  define("wui-confirmation", WuiConfirmationElement);
}

declare global {
  interface HTMLElementTagNameMap {
    "wui-confirmation": WuiConfirmationElement;
  }
}
