/*
 * A file upload: a drop zone that is a button (it opens the native file chooser, and takes dropped
 * files), the files held, each with its remove button beside the zone, and what was turned away,
 * said in a live region. The native file input holds every file held, so a form submits them.
 */
import {
  action,
  asModel,
  asProp,
  attr,
  blueprint,
  call,
  core,
  defined,
  each,
  el,
  element,
  empty,
  fallback,
  from,
  get,
  item,
  not,
  partId,
  prop,
  state,
  string,
  text,
  when,
} from "../format";
import { formAnchor, formAnchorEffect, formValidity } from "./form-values";

const dropzoneLabel = fallback(prop("label"), attr("aria-label"));
const at = get(item("entry"), "index");
const progress = fallback(call("getProgress", at), 0);

export const fileUpload = blueprint({
  name: "FileUpload",
  controller: "FileUpload",
  // The page's own files: what a file input and a drop give.
  typeArguments: { Item: "File" },
  options: {
    accept: asProp(),
    multiple: asProp(),
    maxSize: asProp(),
    maxFiles: asProp(),
    disabled: asProp(),
    // Its `label`, else the `aria-label` written on it: the drop zone's name.
    label: from(dropzoneLabel),
    hint: from(prop("hint")),
    labelledBy: from(attr("aria-labelledby")),
    describedBy: from(attr("aria-describedby")),
    files: asModel({ current: call("getFiles") }),
    progress: asProp(),
    onError: asProp(),
    onFilesAdd: asProp(),
    thumbnails: asProp(),
    // The drop zone asks; the page opens the native input's chooser.
    openPicker: from(action("openFilePicker", element("input"))),
  },
  parts: {
    FileUpload: {
      tag: "div",
      part: "root",
      class: ["wui-file-upload"],
      props: {
        label: {
          type: "string",
          description:
            "The drop zone's accessible name (the strings table's `fileUpload.dropzone` by default). Without it, the `aria-label` written on the file upload.",
        },
        hint: { type: "string", description: "Helper text shown under the drop zone's label." },
        name: {
          type: "string",
          description: "The name the files are submitted under with a form, by the native input.",
        },
        form: {
          type: "string",
          description:
            "The ID of the form the files are submitted with, when not the one it sits in.",
        },
        required: { type: "boolean", description: "The form is invalid while no file is held." },
      },
      effects: [
        // The native input holds every file held, not only the last ones picked.
        {
          follows: call("getFiles"),
          run: core("fillFileInput", element("input"), call("getFiles")),
        },
        // The thumbnails of files that went are let go.
        { follows: call("getFiles"), run: call("releasePreviews") },
        // The form hears of each change, as of a native control's.
        formAnchorEffect(call("getFiles")),
      ],
      // Every thumbnail is let go as the upload goes.
      dispose: "dispose",
      children: [
        el("input", {
          part: "input",
          ref: "input",
          attrs: { name: prop("name"), form: prop("form") },
          children: [],
        }),
        // The native input submits the files; this one speaks for them to the form (`required`,
        // its reset) and sends a person back to the drop zone.
        formAnchor("file-upload", {
          value: core("fileNames", call("getFiles")),
          control: partId,
          required: prop("required"),
          disabled: prop("disabled"),
          form: prop("form"),
          // As its form resets, the files held go.
          reset: call("reset"),
        }),
        el("div", {
          part: "dropzone",
          class: ["wui-file-upload__dropzone"],
          // Its ID, which its form's anchor points at, and a field's label names it by.
          args: [partId],
          // The drop zone is where the files' validity shows.
          validity: formValidity(prop("name")),
          children: [
            el("span", {
              class: ["wui-file-upload__text"],
              children: [text(fallback(dropzoneLabel, string("fileUpload", "dropzone")))],
            }),
            when(defined(prop("hint")), [
              // Between the two in the text as well, as in the name they make together.
              " ",
              el("span", { class: ["wui-file-upload__hint"], children: [text(prop("hint"))] }),
            ]),
          ],
        }),
        when(not(empty(call("getFiles"))), [
          el("div", {
            part: "list",
            class: ["wui-file-upload__list"],
            children: [
              each(
                core("keyedEntries", call("getFiles")),
                "entry",
                [
                  el("div", {
                    part: "item",
                    args: [at],
                    class: ["wui-file-upload__file"],
                    children: [
                      when(defined(call("getPreviewUrl", at)), [
                        el("img", {
                          class: ["wui-file-upload__thumb"],
                          attrs: { src: call("getPreviewUrl", at), alt: "", "aria-hidden": "true" },
                          children: [],
                        }),
                      ]),
                      el("div", {
                        class: ["wui-file-upload__file-body"],
                        children: [
                          el("span", {
                            class: ["wui-file-upload__file-name"],
                            children: [text(get(get(item("entry"), "item"), "name"))],
                          }),
                          when(defined(call("getProgress", at)), [
                            el("div", {
                              part: "progress",
                              args: [at, progress],
                              class: ["wui-file-upload__progress"],
                              children: [
                                el("div", {
                                  part: "progress-bar",
                                  args: [progress],
                                  class: ["wui-file-upload__progress-bar"],
                                  children: [],
                                }),
                              ],
                            }),
                          ]),
                        ],
                      }),
                      el("button", {
                        part: "remove",
                        args: [at],
                        class: ["wui-file-upload__file-remove"],
                        children: ["×"],
                      }),
                    ],
                  }),
                ],
                get(item("entry"), "key"),
              ),
            ],
          }),
        ]),
        when(not(empty(state("rejections"))), [
          el("div", {
            part: "errors",
            class: ["wui-file-upload__errors"],
            children: [
              each(
                core("keyedEntries", state("rejections")),
                "entry",
                [
                  el("div", {
                    class: ["wui-file-upload__error"],
                    children: [text(get(get(item("entry"), "item"), "message"))],
                  }),
                ],
                get(item("entry"), "key"),
              ),
            ],
          }),
        ]),
      ],
    },
  },
  unrendered: {
    dropTarget:
      "The root is the drop target: its props (`getRootProps`) carry the drop target's listeners.",
  },
});
