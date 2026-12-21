/*
 * An alert: a message the page says at once (role "alert"), with an icon for its color, and a
 * dismiss button when it is dismissible. Dismissed, it leaves the page.
 */
import {
  asProp,
  blueprint,
  call,
  cleared,
  el,
  emit,
  eq,
  from,
  icon,
  ifElse,
  not,
  omit,
  prop,
  slot,
  slotted,
  text,
  when,
} from "../format";

const glyph = (color: string, glyph: string, otherwise: ReturnType<typeof ifElse> | string) =>
  ifElse(eq(prop("color"), color), glyph, otherwise);

export const alert = blueprint({
  name: "Alert",
  controller: "Alert",
  options: {
    color: asProp({ default: "info" }),
    onDismiss: from(emit("dismiss")),
    locale: omit("The provider's, which the controller reads through its strings."),
  },
  parts: {
    Alert: {
      childrenDescription: "Message and supporting content of the alert.",
      tag: "div",
      part: "root",
      when: not(call("isDismissed")),
      class: ["wui-alert", "wui-alert--{color}"],
      props: {
        dismissible: { type: "boolean", description: "Whether it has a dismiss button." },
      },
      events: ["dismiss"],
      children: [
        // An icon given as nothing (React's `icon={null}`) takes its place away.
        when(not(cleared("icon")), [
          el("span", {
            part: "icon",
            class: ["wui-alert__icon"],
            children: [
              slot({
                name: "icon",
                fallback: [
                  text(
                    glyph("success", "✓", glyph("warning", "⚠", glyph("destructive", "✕", "ℹ"))),
                  ),
                ],
              }),
            ],
          }),
        ]),
        el("div", { part: "body", class: ["wui-alert__body"], children: [slot()] }),
        when(slotted("action"), [
          el("div", {
            part: "action",
            class: ["wui-alert__action"],
            children: [slot({ name: "action" })],
          }),
        ]),
        when(prop("dismissible"), [
          el("button", { part: "close", class: ["wui-alert__close"], children: [icon("close")] }),
        ]),
      ],
    },
    AlertTitle: { description: "Its title.", tag: "h5", class: ["wui-alert__title"] },
    AlertDescription: {
      description: "What it says.",
      tag: "p",
      class: ["wui-alert__description"],
    },
  },
});
