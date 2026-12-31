/*
 * A picture in a frame whose size never changes: while the picture is on its way, once it is there,
 * and if it does not come, when the frame holds what stands in for it and, where the consumer
 * listens for `retry`, a button that asks for it again. On the picture: a badge, a layer of the
 * consumer's, a shade, and a line that says how far the reader has got.
 */
import {
  and,
  asProp,
  blueprint,
  call,
  core,
  defined,
  el,
  element,
  emit,
  eq,
  from,
  icon,
  ifElse,
  listens,
  none,
  not,
  omit,
  or,
  prop,
  slot,
  slotted,
  string,
  text,
  when,
} from "../format";

const alt = prop("alt");
const retryable = call("isRetryable");
const stands = or(slotted("fallback"), defined(prop("fallbackText")));
const badgeAs = (tag: string) =>
  el(tag, {
    part: "badge",
    class: [
      "wui-image__badge",
      { class: "wui-image__badge--danger", when: eq(prop("badgeTone"), "danger") },
    ],
    children: [slot({ name: "badge", fallback: [text(prop("badge"))] })],
  });

const picture = el("img", {
  part: "picture",
  class: ["wui-image__picture"],
  ref: "picture",
  children: [],
});
const standsIn = el("span", {
  part: "fallback",
  class: ["wui-image__fallback"],
  // The tone a name has: the frame's while the name stands in for the picture.
  attrs: {
    "data-tone": ifElse(
      and(defined(prop("fallbackText")), eq(prop("fallbackTone"), "name")),
      core("imageToneOf", prop("fallbackText")),
      none,
    ),
  },
  children: [
    slot({
      name: "fallback",
      fallback: [
        when(defined(prop("fallbackText")), [
          el("span", {
            class: [
              "wui-image__name",
              {
                class: "wui-image__name--vertical",
                when: eq(prop("fallbackDirection"), "vertical"),
              },
            ],
            children: [text(core("imageNameOf", prop("fallbackText"), prop("fallbackDirection")))],
          }),
        ]),
      ],
    }),
    when(and(call("isFailed"), not(retryable), not(stands)), [
      el("span", {
        class: ["wui-image__message"],
        children: [
          el("span", { class: ["wui-image__words"], children: [text(string("image", "failed"))] }),
        ],
      }),
    ]),
  ],
});
const asksAgain = el("button", {
  part: "retry",
  class: ["wui-image__retry"],
  children: [
    el("span", {
      class: ["wui-image__message", { class: "wui-image__message--corner", when: stands }],
      children: [
        icon("retry"),
        el("span", {
          class: ["wui-image__words"],
          children: [
            when(alt, [el("span", { class: ["wui-sr-only"], children: [text(alt)] }), " "]),
            text(string("image", "retry")),
          ],
        }),
      ],
    }),
  ],
});

export const image = blueprint({
  name: "Image",
  controller: "Image",
  options: {
    src: asProp(),
    srcSet: asProp(),
    placeholder: asProp(),
    sizes: asProp(),
    alt: asProp(),
    ratio: asProp(),
    fit: asProp({ default: "auto" }),
    position: asProp(),
    loading: asProp({ default: "lazy" }),
    priority: asProp(),
    onRetry: from(ifElse(listens("retry"), emit("retry"), none)),
    onBadge: from(ifElse(listens("badge"), emit("badge"), none)),
    now: omit("The clock, the default."),
  },
  parts: {
    Image: {
      childrenDescription:
        "A layer over the picture, cut to its corners: a sign that it plays, a line of text with a button.",
      description:
        "A picture in a frame that keeps its size before the picture comes, once it has, and if it never does.",
      tag: "span",
      part: "root",
      class: [
        "wui-image",
        { class: "wui-image--soft", when: prop("soft") },
        { class: "wui-image--sized", when: defined(prop("width")) },
        {
          class: "wui-image--natural",
          when: and(not(defined(prop("ratio"))), eq(prop("fit"), "auto")),
        },
        {
          class: "wui-image--fill",
          when: and(not(defined(prop("ratio"))), not(eq(prop("fit"), "auto"))),
        },
      ],
      variants: {
        radius: {
          none: "wui-image--radius-none",
          sm: "wui-image--radius-sm",
          base: "wui-image--radius-base",
          md: "",
          lg: "wui-image--radius-lg",
          full: "wui-image--radius-full",
        },
        fade: { none: "", bottom: "wui-image--fade-bottom" },
        ground: { sunken: "", white: "wui-image--ground-white" },
      },
      defaultVariants: { radius: "md", fade: "none", ground: "sunken" },
      variantDescriptions: {
        radius: "Its corners, from the theme; `none` for a picture that runs from edge to edge.",
        fade: "`bottom` lets its lower part run out into the page, on a dark theme only.",
        ground:
          "What a picture that does not fill the frame rests on. `white`, on a dark theme too, for what was taken on white, as goods are: the picture has no edge then.",
      },
      props: {
        width: {
          type: "string | number",
          description: "Its width: pixels, or a CSS length. Default: all of its container's.",
        },
        fallbackText: {
          type: "string",
          description:
            "A name written in the place of a picture there is none of, or that did not load; the `fallback` slot can stand in for it.",
        },
        fallbackDirection: {
          type: { oneOf: ["horizontal", "vertical"] },
          default: "horizontal",
          description:
            "How `fallbackText` is written: across, or down as on a book, its first eight letters.",
        },
        fallbackTone: {
          type: { oneOf: ["default", "name"] },
          default: "default",
          description:
            "The colour behind `fallbackText`: the frame's own, or one of eight, always the same for the same name.",
        },
        badge: {
          type: "string",
          description:
            "A few words in its top corner: how many, how long. A button where `onBadge` is given; the `badge` slot can stand in for it.",
        },
        badgeTone: {
          type: { oneOf: ["default", "danger"] },
          default: "default",
          description: "`danger` for what is about to end.",
        },
        progress: {
          type: "number",
          description:
            "How far the reader has got, from 0 to 1: a line along its bottom edge, none at 0.",
        },
        soft: {
          type: "boolean",
          description:
            "Out of focus and dimmed: the ground of the words that lie on it, in its own colors.",
        },
        scrim: {
          type: "number",
          description: "How much it is darkened, from 0 to 1, for what lies on it to be read.",
        },
      },
      events: ["retry", "badge"],
      style: {
        "--wui-image-width": core("cssLength", prop("width")),
        "--wui-image-ratio": prop("ratio"),
      },
      effects: [
        // It may have come, or failed, before anything listened: a page the server rendered.
        { while: call("isShown"), run: call("appear", element("picture")) },
        { follows: prop("src"), run: call("reset") },
      ],
      children: [
        when(
          call("isShown"),
          [
            when(prop("placeholder"), [
              el("span", {
                class: ["wui-image__placeholder"],
                attrs: { "aria-hidden": "true" },
                children: [],
              }),
            ]),
            picture,
          ],
          [standsIn],
        ),
        when(retryable, [asksAgain]),
        when(defined(prop("scrim")), [
          el("span", {
            class: ["wui-image__scrim"],
            style: { opacity: prop("scrim") },
            children: [],
          }),
        ]),
        when(slotted(), [
          el("span", { part: "layer", class: ["wui-image__layer"], children: [slot()] }),
        ]),
        when(prop("progress"), [
          el("span", {
            class: ["wui-image__progress"],
            attrs: { "aria-hidden": "true" },
            style: { "--wui-image-progress": prop("progress") },
            children: [],
          }),
        ]),
        when(or(slotted("badge"), defined(prop("badge"))), [
          when(listens("badge"), [badgeAs("button")], [badgeAs("span")]),
        ]),
      ],
    },
  },
});
