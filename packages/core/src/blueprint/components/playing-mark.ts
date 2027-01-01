/* Three bars that move while something plays: a mark on its cover, or beside its name. */
import { blueprint, el, ifElse, none, prop } from "../format";

export const playingMark = blueprint({
  name: "PlayingMark",
  parts: {
    PlayingMark: {
      description:
        "Three bars that say this one plays, and stand while it is paused. A drawing alone: the item it is on says so with its `current`.",
      tag: "span",
      class: ["wui-playing-mark"],
      props: {
        paused: { type: "boolean", description: "Whether it stands still." },
      },
      attrs: { "data-paused": ifElse(prop("paused"), "", none), "aria-hidden": "true" },
      children: [
        el("span", { children: [] }),
        el("span", { children: [] }),
        el("span", { children: [] }),
      ],
    },
  },
});
