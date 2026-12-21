import { blueprint, defined, el, prop, slot, text, when } from "../format";
import { shortcutShown } from "./shared";

/** A shortcut (`"mod+k"`) as this platform writes it, in the locale's key names. */
const shortcut = (key: "text" | "label") => shortcutShown(prop("shortcut"), key);

export const kbd = blueprint({
  name: "Kbd",
  parts: {
    Kbd: {
      childrenDescription: "Custom keycap content, used in place of the shortcut representation.",
      description: "A key, or a shortcut, as the keyboard shows it.",
      tag: "kbd",
      class: ["wui-kbd"],
      props: {
        shortcut: {
          type: "string",
          description:
            'A shortcut to show, as `"mod+k"` or `"shift+?"`: `mod` is ⌘ on Apple platforms and Ctrl elsewhere, decided on the client once hydrated. A reader hears every key by name. Without it, the content is shown as it is.',
        },
      },
      children: [
        when(
          defined(prop("shortcut")),
          [
            el("span", { attrs: { "aria-hidden": "true" }, children: [text(shortcut("text"))] }),
            el("span", { class: ["wui-sr-only"], children: [text(shortcut("label"))] }),
          ],
          [slot()],
        ),
      ],
    },
  },
});
