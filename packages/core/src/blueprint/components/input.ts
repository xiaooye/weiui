/*
 * A text input, wrapped in a group only while it has decorations: a clear button, a character
 * count, a reveal toggle. In a Field, it takes its ID, description, validity and disabled state
 * from the field.
 */
import {
  action,
  asModel,
  asProp,
  attr,
  blueprint,
  call,
  context,
  el,
  element,
  emit,
  fallback,
  from,
  icon,
  ifElse,
  listens,
  type Node,
  none,
  or,
  prop,
  slot,
  slotted,
  targetValue,
  text,
  update,
  when,
} from "../format";

const addons = ["startAddon", "prefix", "suffix", "endAddon"] as const;
const decorated = or(
  prop("clearable"),
  prop("showCount"),
  call("hasRevealToggle"),
  ...addons.map((name) => slotted(name)),
);
/** What sits beside the input in its group: an addon (an icon, a unit) or inline text ("$"). */
const addon = (name: (typeof addons)[number]) =>
  when(slotted(name), [
    el("span", {
      class: [`wui-input-group__${name === "startAddon" || name === "endAddon" ? "addon" : name}`],
      children: [slot({ name })],
    }),
  ]);
const looks = {
  size: { sm: "wui-input--sm", md: "", lg: "wui-input--lg" },
  variant: { field: "", bare: "wui-input--bare" },
};

const control: Node = el("input", {
  part: "input",
  ref: "input",
  class: [
    "wui-input",
    { class: "wui-input--disabled", when: call("isDisabled") },
    { class: "wui-input--with-addons", when: decorated },
  ],
  variants: looks,
  attrs: { value: call("getValue"), maxlength: prop("maxLength"), readonly: prop("readOnly") },
  // Core takes what is typed from the input event; the owner hears of it here.
  on: { input: update("value", targetValue) },
  // What a form reset returns to; and, as the form resets, the count and the clear button follow.
  properties: { defaultValue: fallback(prop("defaultValue"), "") },
  formReset: call("setValue", fallback(prop("defaultValue"), "")),
  children: [],
});

export const input = blueprint({
  name: "Input",
  controller: "Input",
  options: {
    type: asProp(),
    purpose: asProp(),
    value: asModel({ current: call("getValue") }),
    maxLength: asProp(),
    clearable: asProp(),
    showCount: asProp(),
    revealable: asProp(),
    describedBy: from(attr("aria-describedby")),
    invalid: asProp({ optional: true }),
    disabled: asProp({ optional: true }),
    readOnly: asProp(),
    field: from(context("Field")),
    onEnter: from(ifElse(listens("enter"), emit("enter"), none)),
    onEscape: from(ifElse(listens("escape"), emit("escape"), none)),
    onClear: from(action("clearInput", element("input"))),
  },
  parts: {
    Input: {
      variantDescriptions: {
        size: "Height, padding and typography scale of the input.",
        variant:
          "`bare` has no frame and no ground: the one field of a panel that is all about it. It has no focus ring either: the panel around it is what shows that one is in it, as a dialog that opens with it does.",
      },
      events: ["enter", "escape"],
      forward: "input",
      defaultVariants: { size: "md", variant: "field" },
      render: [
        when(
          decorated,
          [
            el("div", {
              part: "group",
              class: ["wui-input-group"],
              variants: looks,
              children: [
                addon("startAddon"),
                addon("prefix"),
                control,
                when(prop("showCount"), [
                  el("span", {
                    part: "count",
                    class: ["wui-input-group__count"],
                    children: [text(call("getCountText"))],
                  }),
                ]),
                when(call("hasClearButton"), [
                  el("button", {
                    part: "clear",
                    class: ["wui-input-group__clear"],
                    children: [icon("close")],
                  }),
                ]),
                when(call("hasRevealToggle"), [
                  el("button", {
                    part: "reveal",
                    class: ["wui-input-group__reveal"],
                    children: [when(call("isRevealed"), [icon("eye-off")], [icon("eye")])],
                  }),
                ]),
                addon("suffix"),
                addon("endAddon"),
              ],
            }),
          ],
          [control],
        ),
      ],
    },
  },
});
