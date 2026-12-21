import { blueprint, el, prop, slot, when } from "../format";

export const code = blueprint({
  name: "Code",
  parts: {
    Code: {
      childrenDescription: "The code fragment displayed with code typography.",
      description: "Code: inline, or as a block of its own.",
      props: {
        inline: {
          type: "boolean",
          default: true,
          description: "Inline in the text; off, a block (`pre`) of its own.",
        },
      },
      forward: "code",
      render: [
        when(
          prop("inline"),
          [el("code", { ref: "code", class: ["wui-code"], children: [slot()] })],
          [
            el("pre", {
              class: ["wui-code-block"],
              children: [el("code", { ref: "code", children: [slot()] })],
            }),
          ],
        ),
      ],
    },
  },
});
