/*
 * Files added to the prompt by paste, drop or picker. Placed around a PromptInput, it renders no
 * element of its own: the prompt takes pasted and dropped files, waits for uploads before sending
 * and sends the attachments with the text. Removing one moves focus to its neighbour's Remove;
 * a Retry that goes leaves focus on its item's Remove.
 */
import {
  asModel,
  asProp,
  blueprint,
  call,
  defined,
  each,
  el,
  emit,
  eq,
  from,
  get,
  icon,
  ifElse,
  item,
  listens,
  none,
  not,
  omit,
  prop,
  slot,
  text,
  use,
  when,
} from "../../format";

const attachment = item("attachment");
const id = get(attachment, "id");

export const promptAttachments = blueprint({
  name: "PromptAttachments",
  controller: "PromptAttachments",
  entry: "ai",
  options: {
    accept: asProp(),
    maxSize: asProp(),
    maxFiles: asProp(),
    multiple: asProp(),
    disabled: asProp(),
    attachments: asModel(),
    onFilesAccepted: from(ifElse(listens("filesAccepted"), emit("filesAccepted"), none)),
    onReject: from(ifElse(listens("reject"), emit("reject"), none)),
    onRetry: from(ifElse(listens("retry"), emit("retry"), none)),
    openPicker: omit("Its Attach button opens the hidden file input beside it."),
    scheduler: omit("The page's timers, the default."),
  },
  parts: {
    PromptAttachments: {
      childrenDescription: "Attachment picker, list, drop overlay and rejection parts.",
      description:
        "Place it around a PromptInput, with the attachments' parts inside the prompt. It renders no element of its own.",
      events: ["filesAccepted", "reject", "retry"],
      // A list the owner holds: a failure the owner reports is heard.
      effects: [
        {
          follows: prop("attachments"),
          run: ifElse(
            defined(prop("attachments")),
            call("syncAttachments", prop("attachments")),
            none,
          ),
        },
      ],
      render: [slot()],
    },
    PromptAttachmentsPick: {
      childrenDescription: "Custom attachment picker-button content.",
      description: 'The "Attach files" button, and the file picker\'s hidden input beside it.',
      forward: "pick",
      render: [
        // Its icon, unless its content replaces it; named "Attach files" either way.
        el("button", {
          part: "pick",
          ref: "pick",
          children: [slot({ fallback: [icon("attach")] })],
        }),
        el("input", { part: "input" }),
      ],
    },
    PromptAttachmentsList: {
      childrenDescription: "Custom attachment list replacing the default generated list.",
      description: "The attachments, a named list; nothing while there are none.",
      tag: "ul",
      part: "list",
      when: not(eq(get(call("getAttachments"), "length"), 0)),
      children: [
        slot({
          fallback: [
            each(
              call("getAttachments"),
              "attachment",
              [use("PromptAttachment", { props: { attachment } })],
              id,
            ),
          ],
        }),
      ],
    },
    PromptAttachment: {
      description:
        "One attachment, described by its error once it fails. By default: its name, its progress while uploading, its error and Retry when it failed, and Remove.",
      tag: "li",
      part: "item",
      args: [get(prop("attachment"), "id")],
      props: {
        attachment: { type: { core: "PromptAttachment" }, required: true },
      },
      provides: ["attachment"],
      children: [
        slot({
          fallback: [
            use("PromptAttachmentName"),
            when(eq(get(prop("attachment"), "status"), "uploading"), [
              use("PromptAttachmentProgress"),
            ]),
            when(eq(get(prop("attachment"), "status"), "error"), [
              use("PromptAttachmentError"),
              use("PromptAttachmentRetry"),
            ]),
            use("PromptAttachmentRemove"),
          ],
        }),
      ],
    },
    PromptAttachmentName: {
      description: "The file's name: what the progress bar is named by.",
      tag: "span",
      part: "itemName",
      args: [id],
      children: [slot({ fallback: [text(get(attachment, "name"))] })],
    },
    PromptAttachmentProgress: {
      description: 'The upload\'s progress bar, read as "Uploading {name}, {percent}%".',
      tag: "div",
      part: "itemProgress",
      args: [id],
    },
    PromptAttachmentError: {
      description:
        'Why the upload failed (its `error`, else "Upload failed"): the item\'s description.',
      tag: "div",
      part: "itemError",
      args: [id],
      children: [slot({ fallback: [text(call("getErrorText", id))] })],
    },
    PromptAttachmentRetry: {
      description:
        '"Retry {name}", on a failed upload. Once it goes, focus goes to the item\'s Remove.',
      tag: "button",
      part: "itemRetry",
      args: [id],
      children: [slot({ fallback: [icon("retry")] })],
    },
    PromptAttachmentRemove: {
      description:
        "\"Remove {name}\". Focus then goes to the next item's Remove, else the previous one's, else Attach.",
      tag: "button",
      part: "itemRemove",
      args: [id],
      children: [slot({ fallback: [icon("remove")] })],
    },
    PromptAttachmentsDropOverlay: {
      childrenDescription: "Custom drop instruction; defaults to the controller's localized text.",
      description:
        "What the prompt shows while files are dragged over it; hidden from assistive technology.",
      tag: "div",
      part: "dropOverlay",
      children: [slot({ fallback: [text(call("getDropText"))] })],
    },
    PromptAttachmentsRejections: {
      description:
        "Why the latest files were turned away, as text (they were also announced); nothing otherwise.",
      tag: "div",
      part: "rejections",
      when: not(eq(get(call("getRejectionMessages"), "length"), 0)),
      children: [
        each(
          call("getRejectionMessages"),
          "message",
          [el("p", { children: [text(item("message"))] })],
          item("message"),
        ),
      ],
    },
  },
  unrendered: {
    dropTarget: "The PromptInput's form carries it (its `attachments`).",
    pasteTarget: "The PromptInput's textarea carries it (its `attachments`).",
  },
});
