/*
 * One turn by one author: an `article` named by its author, busy while it streams. Inside a
 * MessageList it carries its place (`index`): the list's position, its one Tab stop and its keys.
 * An assistant's message speaks its status ("Responding", "Response complete") once it arrived
 * live; history is silent. `MessageBody` renders the message's parts: text through StreamingText,
 * any other through the `part` slot.
 */
import {
  asProp,
  blueprint,
  call,
  concat,
  context,
  defined,
  eachAt,
  el,
  eq,
  fallback,
  from,
  get,
  item,
  not,
  omit,
  or,
  prop,
  provided,
  rootProp,
  slot,
  slotted,
  text,
  use,
  when,
} from "../../format";

/** A part of the message, as `MessageBody` renders it (its slot's scope calls it `part`). */
const part = item("entry");

export const message = blueprint({
  name: "Message",
  controller: "Message",
  entry: "ai",
  options: {
    role: asProp({ required: true, hostName: "message-role" }),
    status: asProp(),
    authorName: asProp(),
    error: asProp(),
    announce: from(fallback(prop("announce"), provided("announce"))),
    list: from(context("MessageList")),
    index: asProp(),
    scheduler: omit("The page's timers, the default."),
  },
  parts: {
    Message: {
      childrenDescription:
        "MessageAuthor, MessageAvatar, MessageBody, MessageStatus and other message parts.",
      description:
        "Give it its place among the loaded messages (`index`, from 0) inside a MessageList: the list's position, Tab stop and keys are on it.",
      tag: "article",
      part: "root",
      props: {
        announce: {
          type: { oneOf: ["status", "sentences", "complete"] },
          optional: true,
          description: "How its status is spoken; the provider's when absent.",
        },
      },
      syncs: { syncStatus: prop("status") },
      // Once on the page: registered with its list, and spoken when it arrived live.
      effects: [{ while: true, run: call("placed") }],
    },
    MessageAuthor: {
      childrenDescription: "Custom author name; defaults to the name derived by the controller.",
      description:
        'The author\'s name, the message\'s name: "You" or "Assistant" by role when none is given.',
      tag: "div",
      part: "author",
      children: [slot({ fallback: [text(call("getAuthorName"))] })],
    },
    MessageAvatar: {
      childrenDescription:
        "Custom visual representation of the author when an image is not supplied.",
      description:
        'Decoration beside the author: an image (`src`, with `alt=""`: the name is in the author part), or initials or an icon as content.',
      props: {
        src: {
          type: "string",
          optional: true,
          description: "URL of the image representing the message author.",
        },
      },
      render: [
        when(
          defined(prop("src")),
          [el("img", { part: "avatar", args: [true], attrs: { src: prop("src") } })],
          [el("div", { part: "avatar", args: [false], children: [slot()] })],
        ),
      ],
    },
    MessageStatus: {
      childrenDescription: "Custom status text; defaults to the controller's status label.",
      description:
        '"Sending", "Stopped", "Response failed": visible text, not a live region. Nothing otherwise.',
      tag: "div",
      part: "status",
      when: or(slotted(), defined(call("getStatusText"))),
      children: [slot({ fallback: [text(call("getStatusText"))] })],
    },
    MessageActions: {
      childrenDescription: "Actions associated with this message.",
      description: 'A group named "Message actions": copy, retry, edit, feedback.',
      tag: "div",
      part: "actions",
    },
    MessageTime: {
      childrenDescription: "Visible timestamp or other time content.",
      description: "When it was written; the text is the consumer's.",
      tag: "time",
      part: "time",
      args: [prop("dateTime")],
      props: {
        dateTime: {
          type: "string",
          optional: true,
          description: "The machine-readable time (`createdAt`).",
        },
      },
    },
    MessageBody: {
      childrenDescription: "Message content rendered before the structured message parts.",
      description:
        "The message's content: its children, then its `parts`. A text part renders through StreamingText (Markdown unless the user wrote it); every other part through the `part` slot (`{ part, index }`).",
      tag: "div",
      part: "body",
      props: {
        parts: {
          type: { core: "readonly MessagePart[]" },
          optional: true,
          description: "The message's parts.",
        },
      },
      children: [
        slot(),
        when(defined(prop("parts")), [
          eachAt(
            prop("parts"),
            "entry",
            "at",
            [
              slot({
                name: "part",
                scope: { part, index: item("at") },
                fallback: [
                  when(eq(get(part, "type"), "text"), [
                    use("StreamingText", {
                      props: {
                        text: get(part, "text"),
                        streaming: eq(get(part, "state"), "streaming"),
                        citations: get(part, "citations"),
                        markdown: not(eq(rootProp("role"), "user")),
                      },
                    }),
                  ]),
                ],
              }),
            ],
            concat(get(part, "type"), ":", item("at")),
          ),
        ]),
      ],
    },
  },
});
