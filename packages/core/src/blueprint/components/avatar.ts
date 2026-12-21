/*
 * An avatar: a person's picture, or, while it has none or it fails to load, what the consumer
 * gives, else their initials, on a color their name always has. AvatarGroup shows at most `max`
 * of its avatars and says how many more there are.
 */
import {
  and,
  blueprint,
  context,
  core,
  defined,
  el,
  eq,
  fallback,
  get,
  ifElse,
  math,
  none,
  not,
  or,
  own,
  prop,
  registeredAt,
  setOwn,
  slot,
  text,
  when,
} from "../format";

const showImage = and(defined(prop("src")), not(own("failed")));
const colored = and(defined(prop("name")), fallback(prop("colorFromName"), true));
const color = core("nameColorOf", fallback(prop("name"), ""));
const initials = core("initialsOf", prop("name"));
const group = context("AvatarGroup");
// In a group, an avatar past its `max` is not shown (the group counts it in its "+N").
const shown = or(not(defined(group)), math("<", registeredAt, fallback(get(group, "max"), 0)));

export const avatar = blueprint({
  name: "Avatar",
  parts: {
    Avatar: {
      variantDescriptions: {
        size: "Diameter of the avatar.",
      },
      childrenDescription:
        "Custom image or fallback parts replacing the automatically generated avatar content.",
      tag: "span",
      class: [
        "wui-avatar",
        ...(["primary", "success", "warning", "destructive"] as const).map((each) => ({
          class: `wui-avatar--${each}`,
          when: and(colored, eq(color, each)),
        })),
      ],
      variants: {
        size: { sm: "wui-avatar--sm", md: "", lg: "wui-avatar--lg", xl: "wui-avatar--xl" },
      },
      defaultVariants: { size: "md" },
      props: {
        name: {
          type: "string",
          optional: true,
          description: "Whose it is: their initials stand in for a picture.",
        },
        colorFromName: {
          type: "boolean",
          optional: true,
          description:
            "Whether its background is the color of its name. Default: when it has a name.",
        },
        src: { type: "string", optional: true, description: "The picture." },
        alt: {
          type: "string",
          optional: true,
          description: "What the picture shows. Default: the name.",
        },
      },
      own: { failed: false },
      when: shown,
      registers: { with: "AvatarGroup", kind: "item" },
      // The element it registers by.
      ref: "avatar",
      children: [
        when(
          showImage,
          [
            el("img", {
              class: ["wui-avatar__image"],
              attrs: {
                src: prop("src"),
                alt: fallback(prop("alt"), prop("name"), ""),
                "data-alt-missing": ifElse(or(defined(prop("alt")), prop("name")), none, ""),
              },
              // A picture that does not load gives way to the fallback.
              on: { error: setOwn("failed", true) },
            }),
          ],
          [
            slot({
              fallback: [
                when(defined(prop("name")), [
                  el("span", { class: ["wui-avatar__fallback"], children: [text(initials)] }),
                ]),
              ],
            }),
          ],
        ),
      ],
    },
    AvatarImage: {
      description: "Its picture, written out.",
      tag: "img",
      class: ["wui-avatar__image"],
      props: {
        alt: {
          type: "string",
          optional: true,
          description: "Describe the image, or pass an empty string for a decorative picture.",
        },
      },
      attrs: {
        alt: fallback(prop("alt"), ""),
        "data-alt-missing": ifElse(defined(prop("alt")), none, ""),
      },
      children: [],
    },
    AvatarFallback: {
      childrenDescription: "Content displayed while the avatar image is unavailable.",
      description: "What stands in for its picture, written out.",
      tag: "span",
      class: ["wui-avatar__fallback"],
    },
  },
});
