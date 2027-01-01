/*
 * The toaster: the region the page's toasts show in (`toast()` adds them), oldest first, each a
 * `Toast`. Its announcer, on the page from the start, says each polite toast's words.
 */
import {
  asProp,
  blueprint,
  call,
  each,
  el,
  from,
  get,
  item,
  omit,
  provided,
  state,
  text,
  use,
} from "../format";

const shown = item("toast");
const id = get(shown, "id");
const placement = call("getPlacement", id);

export const toaster = blueprint({
  name: "Toaster",
  controller: "Toaster",
  options: {
    position: asProp(),
    queue: omit("The page's queue, which `toast()` writes to: the default."),
    strings: from(provided("strings", "toast")),
  },
  parts: {
    Toaster: {
      tag: "div",
      part: "viewport",
      host: "toasts",
      class: ["wui-toaster", "wui-toaster--{position}"],
      children: [
        el("div", {
          part: "announcer",
          class: ["wui-sr-only"],
          children: [text(state("announcement"))],
        }),
        each(
          call("getToasts"),
          "toast",
          [
            use("Toast", {
              props: {
                title: get(shown, "title"),
                description: get(shown, "description"),
                variant: get(shown, "variant"),
                duration: get(shown, "duration"),
                actionLabel: get(get(shown, "action"), "label"),
                index: get(placement, "index"),
                total: get(placement, "total"),
                expanded: get(placement, "expanded"),
              },
              on: {
                dismiss: call("dismissalOf", id),
                action: get(get(shown, "action"), "onClick"),
              },
            }),
          ],
          id,
        ),
      ],
    },
  },
});
