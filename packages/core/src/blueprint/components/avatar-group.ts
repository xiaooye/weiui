/*
 * Avatars side by side: at most `max`, then how many more. Its avatars register with it, so it
 * knows how many there are without reading its content.
 */
import {
  blueprint,
  concat,
  el,
  get,
  invoke,
  math,
  prop,
  provided,
  registry,
  slot,
  text,
  when,
} from "../format";

const more = math("-", get(registry, "length"), prop("max"));

export const avatarGroup = blueprint({
  name: "AvatarGroup",
  parts: {
    AvatarGroup: {
      childrenDescription:
        "Avatar instances displayed together, subject to the maximum visible count.",
      tag: "div",
      class: ["wui-avatar-group"],
      props: { max: { type: "number", default: 3, description: "At most how many it shows." } },
      // Its avatars register with it, so that it knows how many there are without reading them.
      registry: true,
      provides: ["max"],
      children: [
        slot(),
        when(math(">", more, 0), [
          el("span", {
            class: ["wui-avatar", "wui-avatar--overflow"],
            attrs: {
              role: "img",
              "aria-label": invoke(
                get(provided("strings", "avatar"), "more"),
                more,
                provided("format"),
              ),
            },
            children: [text(concat("+", more))],
          }),
        ]),
      ],
    },
  },
});
