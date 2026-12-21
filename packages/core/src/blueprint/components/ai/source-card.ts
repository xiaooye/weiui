/*
 * A source, file or artifact as one card that is one control: a link (its URL checked), a button
 * when only its owner opens it (`open`), or plain text. Named by its title, described by its kind
 * and host; nothing inside it is interactive.
 */
import {
  asProp,
  blueprint,
  call,
  el,
  emit,
  eq,
  from,
  get,
  ifElse,
  listens,
  type Node,
  none,
  not,
  omit,
  slot,
  text,
  when,
} from "../../format";

const hidden = (method: string) => get(get(call(method), "attributes"), "hidden");

const content: Node[] = [
  el("span", { part: "icon", children: [slot({ name: "icon" })] }),
  el("span", { part: "title", children: [text(call("getTitle"))] }),
  el("span", { part: "kind", children: [text(call("getKindText"))] }),
  when(not(hidden("getHostProps")), [
    el("span", { part: "host", children: [text(call("getHost"))] }),
  ]),
  when(not(hidden("getNewTabProps")), [
    el("span", { part: "newTab", children: [text(call("getNewTabText"))] }),
  ]),
];

const card = (tag: string) => el(tag, { part: "root", ref: "root", children: content });

export const sourceCard = blueprint({
  name: "SourceCard",
  controller: "SourceCard",
  entry: "ai",
  options: {
    source: asProp({ required: true }),
    onOpen: from(ifElse(listens("open"), emit("open"), none)),
    linkTarget: asProp(),
    allowedProtocols: asProp(),
    scheduler: omit("The page's timers, the default."),
  },
  parts: {
    SourceCard: {
      forward: "root",
      events: ["open"],
      render: [
        when(
          eq(call("getElement"), "a"),
          [card("a")],
          [when(eq(call("getElement"), "button"), [card("button")], [card("div")])],
        ),
      ],
    },
  },
});
