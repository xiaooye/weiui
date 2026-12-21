/* An Input for searching: of type "search", clearable unless told otherwise, with a magnifier. */
import { blueprint, fallback, icon, prop } from "../format";

export const searchInput = blueprint({
  name: "SearchInput",
  parts: {
    SearchInput: {
      description:
        "An Input for searching: of type `search`, with a magnifier before it, and clearable unless `clearable` is false. It takes every other prop of Input.",
      props: {
        clearable: {
          type: "boolean",
          optional: true,
          description: "Shows a button that clears the input while it holds text. Default: true.",
        },
      },
      preset: {
        part: "Input",
        props: { type: "search", clearable: fallback(prop("clearable"), true) },
        slots: { startAddon: [icon("search")] },
      },
    },
  },
});
