/*
 * One toast: a status, or an alert when it is urgent (an error, a warning), that goes once its
 * duration has run — its time standing still while the pointer or focus is on it — or when it is
 * closed, swiped away or its action taken (`dismiss`). A toaster renders the page's toasts as
 * these; a polite one says its words through the toaster's announcer as it is shown.
 */
import {
  asProp,
  blueprint,
  context,
  core,
  defined,
  el,
  element,
  emit,
  eq,
  from,
  get,
  invoke,
  not,
  omit,
  or,
  prop,
  slot,
  slotted,
  text,
  when,
} from "../format";

/** An error or a warning interrupts; any other toast is announced politely. */
const urgent = or(eq(prop("variant"), "destructive"), eq(prop("variant"), "warning"));

export const toast = blueprint({
  name: "Toast",
  controller: "Toast",
  options: {
    duration: asProp(),
    onDismiss: from(emit("dismiss")),
    urgent: from(urgent),
    scheduler: omit("The page's timers, the default."),
    now: omit("The clock, the default."),
  },
  parts: {
    Toast: {
      tag: "div",
      part: "root",
      class: ["wui-toast", "wui-toast--{variant}"],
      args: [{ index: prop("index"), total: prop("total"), expanded: prop("expanded") }],
      props: {
        variant: {
          type: { oneOf: ["default", "success", "destructive", "warning", "loading"] },
          default: "default",
          description: "How it looks; a destructive or a warning toast is urgent, an alert.",
        },
        title: {
          type: "string",
          description: "Its title; the `title` slot can stand in for it.",
          hostName: "toast-title",
        },
        description: {
          type: "string",
          description: "Its description; the `description` slot can stand in for it.",
        },
        actionLabel: {
          type: "string",
          description: "The label of its action button, shown while given: `action` runs it.",
        },
        index: { type: "number", default: 0, description: "Its place in the stack, oldest first." },
        total: { type: "number", default: 1, description: "How many toasts the stack holds." },
        expanded: { type: "boolean", description: "Whether the stack is spread out." },
      },
      events: ["dismiss", "action"],
      // Its timer runs while it is on the page: started as it is shown, again with a new
      // duration, and stopped as it goes.
      active: { while: true, start: "start", stop: "stop" },
      // A polite toast's words go to the toaster's announcer as it is shown, and are taken back
      // as it goes; an urgent one is an alert, read as it arrives.
      effects: [
        {
          while: not(urgent),
          run: invoke(get(context("Toaster"), "announce"), core("toastWords", element("self"))),
        },
      ],
      children: [
        el("div", {
          part: "content",
          class: ["wui-toast__content"],
          children: [
            el("div", {
              part: "title",
              class: ["wui-toast__title"],
              children: [slot({ name: "title", fallback: [text(prop("title"))] })],
            }),
            when(or(defined(prop("description")), slotted("description")), [
              el("div", {
                part: "description",
                class: ["wui-toast__description"],
                children: [slot({ name: "description", fallback: [text(prop("description"))] })],
              }),
            ]),
          ],
        }),
        when(defined(prop("actionLabel")), [
          el("button", {
            part: "action",
            args: [emit("action")],
            class: ["wui-toast__action"],
            children: [text(prop("actionLabel"))],
          }),
        ]),
        el("button", { part: "close", class: ["wui-toast__close"], children: ["×"] }),
      ],
    },
  },
});
