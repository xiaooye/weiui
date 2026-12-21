import { blueprint, defined, el, eq, not, prop, slot, slotted, text, when } from "../format";

export const emptyState = blueprint({
  name: "EmptyState",
  parts: {
    EmptyState: {
      description:
        "What a view shows while it has nothing in it: a title, a description, and what to do next (the `action` slot); an `icon` and an `illustration` slot above.",
      tag: "div",
      class: [
        "wui-empty-state",
        { class: "wui-empty-state--{size}", when: not(eq(prop("size"), "md")) },
        { class: "wui-empty-state--horizontal", when: eq(prop("orientation"), "horizontal") },
      ],
      props: {
        title: {
          type: "string",
          required: true,
          description: "Its heading.",
          hostName: "empty-state-title",
        },
        description: { type: "string", description: "Text under the title." },
        size: { type: { oneOf: ["sm", "md", "lg"] }, default: "md", description: "Its scale." },
        orientation: {
          type: { oneOf: ["vertical", "horizontal"] },
          default: "vertical",
          description: "Whether the pieces stack or sit side by side.",
        },
      },
      children: [
        when(slotted("illustration"), [
          el("div", {
            class: ["wui-empty-state__illustration"],
            children: [slot({ name: "illustration" })],
          }),
        ]),
        when(slotted("icon"), [
          el("div", { class: ["wui-empty-state__icon"], children: [slot({ name: "icon" })] }),
        ]),
        el("div", {
          class: ["wui-empty-state__body"],
          children: [
            el("h3", { class: ["wui-empty-state__title"], children: [text(prop("title"))] }),
            when(defined(prop("description")), [
              el("p", {
                class: ["wui-empty-state__description"],
                children: [text(prop("description"))],
              }),
            ]),
            when(slotted("action"), [
              el("div", {
                class: ["wui-empty-state__action"],
                children: [slot({ name: "action" })],
              }),
            ]),
          ],
        }),
      ],
    },
  },
});
