// Generated from packages/core/src/blueprint/components/file-upload.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated 4fff912acdaf436f
import {
  announceFormValue,
  type FileRejection,
  fieldValidityProps,
  fileNames,
  fileUploadStrings,
  fillFileInput,
  formFieldInvalid,
  keyedEntries,
} from "@weiui/core";
import { createFileUploadController } from "@weiui/core/controllers";
import { openFilePicker } from "./runtime/actions.js";
import { checks } from "./runtime/checks.js";
import { ctx } from "./runtime/context.js";
import { dispose } from "./runtime/dispose.js";
import { effects } from "./runtime/effects.js";
import {
  attr,
  type Dyn,
  define,
  type Family,
  type Place,
  WuiElement,
  w,
  type X,
} from "./runtime/element.js";
import { empty } from "./runtime/expr.js";
import { formReset } from "./runtime/hooks.js";
import { it } from "./runtime/item.js";
import { binding, ch, ov } from "./runtime/models.js";
import { pid } from "./runtime/pid.js";
import { locale } from "./runtime/provided.js";
import { el, hide, list, lit, text } from "./runtime/render.js";

/** The events `<wui-file-upload>` and its parts dispatch. */
export interface WuiFileUploadEventMap extends HTMLElementEventMap {
  /** The files a user asked for. Cancelable: preventing it keeps the files as it was. */
  "files-change": CustomEvent<readonly File[]>;
}

/** FileUpload's plan, compiled: its parts, its models and its controller. */
const family: Family = {
  t: "file-upload",
  root: {
    n: "FileUpload",
    r: (x: X, pl: Place) => {
      el(
        x,
        pl,
        "1",
        { m: ["div", "root", 1] },
        (node: Element) => {
          w(x, node, x.c.getRootProps?.(), ["wui-file-upload"]);
        },
        (pl: Place) => {
          el(x, pl, "2", { m: ["input", "input"], r: "input" }, (node: Element) => {
            w(x, node, x.c.getInputProps?.(), [], { a: { name: x.p("name"), form: x.p("form") } });
          });
          el(x, pl, "3", { m: ["input", "hiddenInput"], r: "formAnchor" }, (node: Element) => {
            w(x, node, undefined, [x.p("required") ? "wui-sr-only" : undefined], {
              a: {
                "data-wui-component": "file-upload",
                "data-part": "hiddenInput",
                "data-wui-name": x.p("name"),
                "data-wui-control": pid(x),
                "data-required": x.p("required") ? "" : undefined,
                type: x.p("required") ? "text" : "hidden",
                form: x.p("form"),
                tabindex: "-1",
                "aria-hidden": "true",
                autocomplete: "off",
                required: x.p("required"),
                disabled: x.p("disabled"),
                value: fileNames(x.c.getFiles?.() as never),
              },
            });
            formReset(x, node, "3", () => x.c.reset?.());
          });
          el(
            x,
            pl,
            "4",
            { m: ["div", "dropzone"] },
            (node: Element) => {
              w(
                x,
                node,
                fieldValidityProps(
                  (x.c.getDropzoneProps?.(pid(x)) ?? {}) as never,
                  ctx(x, "wui-field") as never,
                  formFieldInvalid(ctx(x, "wui-form") as never, x.p("name") as never) as never,
                ),
                ["wui-file-upload__dropzone"],
              );
            },
            (pl: Place) => {
              el(
                x,
                pl,
                "5",
                { m: ["span"] },
                (node: Element) => {
                  w(x, node, undefined, ["wui-file-upload__text"]);
                },
                (pl: Place) => {
                  text(
                    x,
                    pl,
                    "6",
                    x.p("label") ?? attr(x, "aria-label") ?? fileUploadStrings.dropzone,
                  );
                },
              );
              if (x.p("hint") !== undefined) {
                lit(x, pl, "8", " ");
                el(
                  x,
                  pl,
                  "9",
                  { m: ["span"] },
                  (node: Element) => {
                    w(x, node, undefined, ["wui-file-upload__hint"]);
                  },
                  (pl: Place) => {
                    text(x, pl, "10", x.p("hint"));
                  },
                );
              } else {
              }
            },
          );
          if (!empty(x.c.getFiles?.())) {
            el(
              x,
              pl,
              "12",
              {
                m: ["div", "list"],
                q: [
                  ["div", "item"],
                  ["div", "progress"],
                  ["div", "progress-bar"],
                  ["button", "remove"],
                ],
              },
              (node: Element) => {
                w(x, node, x.c.getListProps?.(), ["wui-file-upload__list"]);
              },
              (pl: Place) => {
                const each1 = (x: X, pl: Place, k: string, of: unknown): void => {
                  for (const v of list(of)) {
                    const x1 = x.at(new Map<string, unknown>([...(x.i ?? []), ["entry", v]]));
                    const k1 = JSON.stringify((it(x1, "entry") as unknown as Dyn)?.key);
                    el(
                      x1,
                      pl,
                      `${k}.${k1}.14`,
                      {
                        m: ["div", "item"],
                        q: [
                          ["div", "progress"],
                          ["div", "progress-bar"],
                          ["button", "remove"],
                        ],
                      },
                      (node: Element) => {
                        w(
                          x1,
                          node,
                          x1.c.getItemProps?.((it(x1, "entry") as unknown as Dyn)?.index),
                          ["wui-file-upload__file"],
                        );
                      },
                      (pl: Place) => {
                        if (
                          x1.c.getPreviewUrl?.((it(x1, "entry") as unknown as Dyn)?.index) !==
                          undefined
                        ) {
                          el(x1, pl, `${k}.${k1}.16`, { m: ["img"] }, (node: Element) => {
                            w(x1, node, undefined, ["wui-file-upload__thumb"], {
                              a: {
                                src: x1.c.getPreviewUrl?.(
                                  (it(x1, "entry") as unknown as Dyn)?.index,
                                ),
                                alt: "",
                                "aria-hidden": "true",
                              },
                            });
                          });
                        } else {
                        }
                        el(
                          x1,
                          pl,
                          `${k}.${k1}.17`,
                          {
                            m: ["div"],
                            q: [
                              ["div", "progress"],
                              ["div", "progress-bar"],
                            ],
                          },
                          (node: Element) => {
                            w(x1, node, undefined, ["wui-file-upload__file-body"]);
                          },
                          (pl: Place) => {
                            el(
                              x1,
                              pl,
                              `${k}.${k1}.18`,
                              { m: ["span"] },
                              (node: Element) => {
                                w(x1, node, undefined, ["wui-file-upload__file-name"]);
                              },
                              (pl: Place) => {
                                text(
                                  x1,
                                  pl,
                                  `${k}.${k1}.19`,
                                  ((it(x1, "entry") as unknown as Dyn)?.item as unknown as Dyn)
                                    ?.name,
                                );
                              },
                            );
                            if (
                              x1.c.getProgress?.((it(x1, "entry") as unknown as Dyn)?.index) !==
                              undefined
                            ) {
                              el(
                                x1,
                                pl,
                                `${k}.${k1}.21`,
                                { m: ["div", "progress"], q: [["div", "progress-bar"]] },
                                (node: Element) => {
                                  w(
                                    x1,
                                    node,
                                    x1.c.getProgressProps?.(
                                      (it(x1, "entry") as unknown as Dyn)?.index,
                                      x1.c.getProgress?.(
                                        (it(x1, "entry") as unknown as Dyn)?.index,
                                      ) ?? 0,
                                    ),
                                    ["wui-file-upload__progress"],
                                  );
                                },
                                (pl: Place) => {
                                  el(
                                    x1,
                                    pl,
                                    `${k}.${k1}.22`,
                                    { m: ["div", "progress-bar"] },
                                    (node: Element) => {
                                      w(
                                        x1,
                                        node,
                                        x1.c.getProgressBarProps?.(
                                          x1.c.getProgress?.(
                                            (it(x1, "entry") as unknown as Dyn)?.index,
                                          ) ?? 0,
                                        ),
                                        ["wui-file-upload__progress-bar"],
                                      );
                                    },
                                  );
                                },
                              );
                            } else {
                              hide(x1, [
                                ["div", "progress"],
                                ["div", "progress-bar"],
                              ]);
                            }
                          },
                        );
                        el(
                          x1,
                          pl,
                          `${k}.${k1}.23`,
                          { m: ["button", "remove"] },
                          (node: Element) => {
                            w(
                              x1,
                              node,
                              x1.c.getItemRemoveProps?.((it(x1, "entry") as unknown as Dyn)?.index),
                              ["wui-file-upload__file-remove"],
                            );
                          },
                          (pl: Place) => {
                            lit(x1, pl, `${k}.${k1}.24`, "×");
                          },
                        );
                      },
                    );
                  }
                };
                each1(x, pl, "13", keyedEntries(x.c.getFiles?.() as never));
              },
            );
          } else {
            hide(x, [
              ["div", "list"],
              ["div", "item"],
              ["div", "progress"],
              ["div", "progress-bar"],
              ["button", "remove"],
            ]);
          }
          if (!empty(x.c.getState?.().rejections)) {
            el(
              x,
              pl,
              "26",
              { m: ["div", "errors"] },
              (node: Element) => {
                w(x, node, x.c.getErrorsProps?.(), ["wui-file-upload__errors"]);
              },
              (pl: Place) => {
                const each2 = (x: X, pl: Place, k: string, of: unknown): void => {
                  for (const v of list(of)) {
                    const x2 = x.at(new Map<string, unknown>([...(x.i ?? []), ["entry", v]]));
                    const k2 = JSON.stringify((it(x2, "entry") as unknown as Dyn)?.key);
                    el(
                      x2,
                      pl,
                      `${k}.${k2}.28`,
                      { m: ["div"] },
                      (node: Element) => {
                        w(x2, node, undefined, ["wui-file-upload__error"]);
                      },
                      (pl: Place) => {
                        text(
                          x2,
                          pl,
                          `${k}.${k2}.29`,
                          ((it(x2, "entry") as unknown as Dyn)?.item as unknown as Dyn)?.message,
                        );
                      },
                    );
                  }
                };
                each2(x, pl, "27", keyedEntries(x.c.getState?.().rejections as never));
              },
            );
          } else {
            hide(x, [["div", "errors"]]);
          }
        },
      );
    },
    p: {
      accept: [2],
      multiple: [1, false],
      maxSize: [4],
      maxFiles: [4],
      disabled: [1, false],
      progress: [16],
      onError: [16],
      onFilesAdd: [16],
      thumbnails: [1, false],
      label: [2],
      hint: [2],
      name: [2],
      form: [2],
      required: [1, false],
    },
    rf: [
      ["input", ["input", "input"]],
      ["formAnchor", ["input", "hiddenInput"]],
    ],
    b: [
      [dispose, "dispose"],
      [
        effects,
        [
          {
            f: (x: X) => x.c.getFiles?.(),
            run: (x: X) => fillFileInput(x.ref("input") as never, x.c.getFiles?.() as never),
          },
          { f: (x: X) => x.c.getFiles?.(), run: (x: X) => x.c.releasePreviews?.() },
          {
            f: (x: X) => x.c.getFiles?.(),
            run: (x: X) => announceFormValue(x.ref("formAnchor") as never),
          },
        ],
      ],
      [checks, { c: { label: "FileUpload", visible: "FileUpload" } }],
    ],
  },
  k: [
    "dropzone",
    "errors",
    "hiddenInput",
    "input",
    "item",
    "list",
    "progress",
    "progress-bar",
    "remove",
    "root",
  ],
  models: { files: [24, "files-change", (x: X) => x.c.getFiles?.()] },
  ctl: (x: X) =>
    createFileUploadController({
      accept: () => x.p("accept"),
      multiple: () => x.p("multiple"),
      maxSize: () => x.p("maxSize"),
      maxFiles: () => x.p("maxFiles"),
      disabled: () => x.p("disabled"),
      label: () => x.p("label") ?? attr(x, "aria-label"),
      hint: () => x.p("hint"),
      labelledBy: () => attr(x, "aria-labelledby"),
      describedBy: () => attr(x, "aria-describedby"),
      files: () => ov(x.s, "files"),
      onFilesChange: (v: unknown) => ch(x.s, undefined, "files", v),
      progress: () => x.p("progress"),
      get onError() {
        return x.p("onError");
      },
      get onFilesAdd() {
        return x.p("onFilesAdd");
      },
      openPicker: () => openFilePicker(x.ref("input")),
      thumbnails: () => x.p("thumbnails"),
      locale: () => locale(x.s.h),
      strings: () => fileUploadStrings,
    } as never),
  cb: binding,
  names: ["aria-describedby", "aria-label", "aria-labelledby"],
};

/**
 * `<wui-file-upload>`: FileUpload, upgraded in place from the HTML a consumer writes (see the
 * README's reference).
 */
export class WuiFileUploadElement extends WuiElement<WuiFileUploadEventMap> {
  static override readonly family: Family = family;

  /** Comma-separated MIME types (`image/*`, `image/png`) or extensions (`.pdf`). */
  declare accept: string | undefined;

  /**
   * Several files may be selected; otherwise a new file replaces the one held, and the others
   * given with it are turned away (`count`).
   */
  declare multiple: boolean;

  /** The largest a file may be, in bytes. */
  declare maxSize: number | undefined;

  /** The most files that may be held. */
  declare maxFiles: number | undefined;

  declare disabled: boolean;

  /** Upload progress per file name, from 0 to 100. */
  declare progress: Readonly<Record<string, number>> | undefined;

  /** Called with each file that was turned away. */
  declare onError: ((rejection: FileRejection<File>) => void) | undefined;

  /**
   * Called after each attempt to add files — picked, dropped or given to `addFiles` — with the
   * files it took, and those it turned away in the details.
   */
  declare onFilesAdd:
    | ((accepted: File[], details: { rejections: readonly FileRejection<File>[] }) => void)
    | undefined;

  /**
   * Shows a thumbnail of each image file held: `getPreviewUrl` gives an object URL for it, kept
   * while the file is held. (Added 2026-12-17.)
   */
  declare thumbnails: boolean;

  /**
   * The drop zone's accessible name (the strings table's `fileUpload.dropzone` by default).
   * Without it, the `aria-label` written on the file upload.
   */
  declare label: string | undefined;

  /** Helper text shown under the drop zone's label. */
  declare hint: string | undefined;

  /** The name the files are submitted under with a form, by the native input. */
  declare name: string | undefined;

  /** The ID of the form the files are submitted with, when not the one it sits in. */
  declare form: string | undefined;

  /** The form is invalid while no file is held. */
  declare required: boolean;

  /**
   * The files now: setting it changes it without an event. Its attribute `files` is where it
   * starts.
   */
  declare files: readonly File[];
}

/** Registers `<wui-file-upload>`; safe to call more than once. */
export function defineFileUpload(): void {
  define("wui-file-upload", WuiFileUploadElement);
}

declare global {
  interface HTMLElementTagNameMap {
    "wui-file-upload": WuiFileUploadElement;
  }
}
