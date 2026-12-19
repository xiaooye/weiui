// Generated from packages/core/src/blueprint/components/form.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated d88d155ad09be020
import {
  type FormFirstCheck,
  type FormOutput,
  formStrings,
  type StandardSchemaV1,
} from "@weiui/core";
import { createFormValidationController } from "@weiui/core/controllers";
import {
  type Dyn,
  define,
  type Family,
  type Place,
  WuiElement,
  w,
  type X,
} from "./runtime/element.js";
import { it } from "./runtime/item.js";
import { binding } from "./runtime/models.js";
import { discover } from "./runtime/parts.js";
import { locale } from "./runtime/provided.js";
import { el, list, slot, text } from "./runtime/render.js";

/** The events `<wui-form>` and its parts dispatch. */
export interface WuiFormEventMap extends HTMLElementEventMap {}

/** Form's plan, compiled: its parts, its models and its controller. */
const family: Family = {
  t: "form",
  root: {
    n: "Form",
    r: (x: X, pl: Place) => {
      el(
        x,
        pl,
        "1",
        { m: ["form", "root", 1] },
        (node: Element) => {
          w(x, node, x.c.getFormProps?.(), ["wui-form"], { fa: 1 });
        },
        (pl: Place) => {
          slot(x, pl, "default", undefined, 1);
          el(
            x,
            pl,
            "3",
            { m: ["div", "status"] },
            (node: Element) => {
              w(x, node, x.c.getStatusProps?.(), ["wui-sr-only"]);
            },
            (pl: Place) => {
              text(x, pl, "4", x.c.getState?.().announcement);
            },
          );
        },
      );
    },
    p: {
      id: [2],
      schema: [16],
      nativeConstraints: [1, true],
      firstCheck: [2, "submit"],
      values: [16],
      onValidSubmit: [16],
      onInvalidSubmit: [16],
    },
    o: ["form", "root", 1],
    sl: { default: [["form", "root", 1]] },
    pe: [["div", "status"]],
  },
  parts: {
    summary: {
      n: "FormErrorSummary",
      r: (x: X, pl: Place) => {
        el(
          x,
          pl,
          "5",
          { m: ["div", "summary", 1] },
          (node: Element) => {
            w(x, node, x.c.getSummaryProps?.(), ["wui-form-summary"]);
          },
          (pl: Place) => {
            el(
              x,
              pl,
              "6",
              { m: ["p", "summaryTitle"], sl: ["title"] },
              (node: Element) => {
                w(x, node, x.c.getSummaryTitleProps?.(), ["wui-form-summary__title"]);
              },
              (pl: Place) => {
                slot(x, pl, "title", (pl: Place) => {
                  text(x, pl, "8", x.p("title") ?? x.c.getSummaryText?.());
                });
              },
            );
            el(
              x,
              pl,
              "9",
              { m: ["ul"], q: [["a", "summaryLink"]] },
              (node: Element) => {
                w(x, node, undefined, ["wui-form-summary__list"]);
              },
              (pl: Place) => {
                const each1 = (x: X, pl: Place, k: string, of: unknown): void => {
                  for (const v of list(of)) {
                    const x1 = x.at(new Map<string, unknown>([...(x.i ?? []), ["message", v]]));
                    const k1 = JSON.stringify(it(x1, "message"));
                    el(x1, pl, `${k}.${k1}.11`, { m: ["li"] }, undefined, (pl: Place) => {
                      text(x1, pl, `${k}.${k1}.12`, it(x1, "message"));
                    });
                  }
                };
                each1(x, pl, "10", x.c.getState?.().formErrors);
                const each2 = (x: X, pl: Place, k: string, of: unknown): void => {
                  for (const v of list(of)) {
                    const x2 = x.at(new Map<string, unknown>([...(x.i ?? []), ["error", v]]));
                    const k2 = JSON.stringify((it(x2, "error") as unknown as Dyn)?.name);
                    el(
                      x2,
                      pl,
                      `${k}.${k2}.14`,
                      { m: ["li"], q: [["a", "summaryLink"]] },
                      undefined,
                      (pl: Place) => {
                        el(
                          x2,
                          pl,
                          `${k}.${k2}.15`,
                          { m: ["a", "summaryLink"] },
                          (node: Element) => {
                            w(
                              x2,
                              node,
                              x2.c.getSummaryLinkProps?.((it(x2, "error") as unknown as Dyn)?.name),
                              [],
                            );
                          },
                          (pl: Place) => {
                            text(
                              x2,
                              pl,
                              `${k}.${k2}.16`,
                              (it(x2, "error") as unknown as Dyn)?.message,
                            );
                          },
                        );
                      },
                    );
                  }
                };
                each2(x, pl, "13", x.c.getErrors?.());
              },
            );
          },
        );
      },
      p: { title: [2] },
      sl: {
        title: [
          ["p", "summaryTitle"],
          ["div", "summary", 1],
        ],
      },
      pe: [
        ["p", "summaryTitle"],
        ["a", "summaryLink"],
      ],
    },
  },
  k: ["root", "status", "summary", "summaryLink", "summaryTitle"],
  ctl: (x: X) =>
    createFormValidationController({
      id: () => x.s.id(),
      schema: x.p("schema"),
      nativeConstraints: () => x.p("nativeConstraints"),
      firstCheck: () => x.p("firstCheck"),
      values: () => x.p("values"),
      get onValidSubmit() {
        return x.p("onValidSubmit");
      },
      get onInvalidSubmit() {
        return x.p("onInvalidSubmit");
      },
      strings: () => formStrings,
      locale: () => locale(x.s.h),
    } as never),
  pd: discover,
  cb: binding,
};

/**
 * `<wui-form>`: Form, upgraded in place from the HTML a consumer writes (see the README's
 * reference).
 */
export class WuiFormElement extends WuiElement<WuiFormEventMap> {
  static override readonly family: Family = family;

  /** What the whole form's values must be. Its output is what `onValidSubmit` receives. */
  declare schema: StandardSchemaV1 | undefined;

  /** Also check the platform's constraints (`required`, `pattern`, `type` …). */
  declare nativeConstraints: boolean;

  /** When a field is first checked. */
  declare firstCheck: FormFirstCheck;

  /**
   * The values, when the owner holds them; read from the form's controls (`FormData`) otherwise.
   * A name given more than once (checkboxes) reads as a list.
   */
  declare values: unknown | undefined;

  /**
   * Called with the values once a submit passes every check: the schema's output, when there is
   * one. Without it, a form that passes is submitted as the platform would.
   */
  declare onValidSubmit:
    | ((values: FormOutput<StandardSchemaV1 | undefined>, details: { submitter: unknown }) => void)
    | undefined;

  /** Called with the errors, by name, after a submit fails. */
  declare onInvalidSubmit: ((errors: Readonly<Record<string, string>>) => void) | undefined;
}

/** Registers `<wui-form>`; safe to call more than once. */
export function defineForm(): void {
  define("wui-form", WuiFormElement);
}

declare global {
  interface HTMLElementTagNameMap {
    "wui-form": WuiFormElement;
  }
}
