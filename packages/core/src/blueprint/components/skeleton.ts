import { blueprint, core, each, el, eq, item, not, prop, range, slot, when } from "../format";

const skeletonLine = el("div", {
  class: [
    "wui-skeleton",
    { class: "wui-skeleton--text", when: eq(prop("variant"), "text") },
    { class: "wui-skeleton--circle", when: eq(prop("variant"), "circle") },
  ],
  attrs: { "aria-hidden": "true" },
  style: {
    "inline-size": core("cssLength", prop("width")),
    "block-size": core("cssLength", prop("height")),
  },
  children: [],
});

export const skeleton = blueprint({
  name: "Skeleton",
  parts: {
    Skeleton: {
      childrenDescription: "Content displayed in place of the skeleton once visible is false.",
      description:
        "Where content is still loading: one block, or `count` of them; its content once `visible` is off.",
      props: {
        variant: {
          type: { oneOf: ["text", "circle", "rect"] },
          default: "rect",
          description: "Its shape.",
        },
        visible: {
          type: "boolean",
          default: true,
          description: "Shown while on; the content stands in its place once it is off.",
        },
        width: {
          type: "string | number",
          description: "Its inline size: any CSS length, or a number of pixels.",
        },
        height: {
          type: "string | number",
          description: "Its block size: any CSS length, or a number of pixels.",
        },
        count: { type: "number", default: 1, description: "How many blocks, one above another." },
      },
      render: [
        when(
          not(prop("visible")),
          [slot()],
          [each(range(prop("count")), "line", [skeletonLine], item("line"))],
        ),
      ],
    },
  },
});
