/*
 * The composer: a form holding the textarea, a toolbar and one Send/Stop button that is never
 * swapped, so focus stays on it as a response starts and ends. Enter sends — never while an input
 * method composes. Inside PromptAttachments it takes pasted and dropped files and waits for their
 * uploads; inside PromptTrigger its textarea opens the command and mention lists. It grows with
 * its text: by CSS `field-sizing` where the browser has it, else by measuring.
 */
import {
  asModel,
  asProp,
  blueprint,
  call,
  concat,
  context,
  core,
  el,
  emit,
  eq,
  from,
  icon,
  measured,
  not,
  omit,
  prop,
  slot,
  text,
  use,
  when,
} from "../../format";

export const promptInput = blueprint({
  name: "PromptInput",
  controller: "PromptInput",
  entry: "ai",
  options: {
    value: asModel(),
    label: asProp({ optional: true }),
    // A prop, not an emit: its answer counts (`false` vetoes, a promise is waited on). A custom
    // element reports each send as `prompt-submit` too, for a page of markup alone; not `submit`,
    // the name of the native event its own form lets bubble.
    onSubmit: asProp({ event: "prompt-submit" }),
    onStop: from(emit("stop")),
    streaming: asProp(),
    submitWhileStreaming: asProp(),
    submitKey: asProp(),
    attached: asProp({ optional: true }),
    attachmentsPending: asProp({ optional: true }),
    minRows: asProp(),
    maxRows: asProp(),
    maxLength: asProp(),
    disabled: asProp(),
    clearOnSubmit: asProp(),
    attachments: from(context("PromptAttachments")),
    trigger: from(context("PromptTrigger")),
    scheduler: omit("The page's timers, the default."),
  },
  parts: {
    PromptInput: {
      childrenDescription:
        "PromptInputTextarea, toolbar, hint and submit controls forming the prompt.",
      description:
        "Its `submit` listener (`@submit`) is handed the text and `{ attachments }`; its answer `false` vetoes the send, and a promise that rejects or resolves to `false` gives the text back.",
      tag: "form",
      part: "root",
      events: ["stop"],
    },
    PromptInputTextarea: {
      description:
        "Named, described by the hint, sending on Enter. It renders the visually hidden hint after itself unless `hint` is false.",
      forward: "textarea",
      ref: "textarea",
      props: {
        hint: {
          type: "boolean",
          default: true,
          description: "Render the hint after the textarea.",
        },
      },
      // Fitted to its text after each render, where CSS cannot grow it.
      measure: {
        read: "contentHeight",
        into: "fit",
        while: not(core("supportsFieldSizing")),
        style: { height: concat(measured("height"), "px"), "overflow-y": measured("overflowY") },
      },
      render: [
        el("textarea", { part: "textarea", ref: "textarea" }),
        when(prop("hint"), [use("PromptInputHint")]),
      ],
    },
    PromptInputHint: {
      childrenDescription: "Custom hint text; defaults to the controller's current hint.",
      description:
        'How to send, visually hidden: the textarea\'s description ("Enter to send, Shift+Enter for a new line"). The textarea renders it; render it yourself only with `hint` false on the textarea.',
      tag: "div",
      part: "hint",
      class: ["wui-sr-only"],
      children: [slot({ fallback: [text(call("getHintText"))] })],
    },
    PromptInputToolbar: {
      childrenDescription: "Controls accompanying the prompt textarea.",
      description:
        "The row under the textarea: attach and voice at its start, Send/Stop at its end.",
      tag: "div",
      part: "toolbar",
    },
    PromptInputSubmit: {
      childrenDescription:
        "Custom submit-button content, replacing the default submit or stop presentation.",
      description:
        'Send, and Stop while a response streams: named "Send message" or "Stop response" whatever its content (an icon).',
      tag: "button",
      part: "submit",
      // Its icon follows its state; the consumer's content replaces it.
      children: [
        slot({
          fallback: [when(eq(call("getSubmitState"), "streaming"), [icon("stop")], [icon("send")])],
        }),
      ],
    },
  },
});
