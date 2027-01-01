/*
 * A button. In a ButtonGroup it takes the group's size while it has none of its own. A loading
 * button keeps its name and its place in the tab order (`aria-disabled`, not `disabled`), takes
 * no press, and says through the page's live region that it is loading.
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
  none,
  not,
  or,
  page,
  prop,
  provided,
  slot,
  slotted,
  use,
  when,
} from "../format";
import { atSizeOf, atSizeProp, lineClass, lineProp } from "./shared";

/** The sizes of a button, and of a group's buttons. */
export const buttonSizes = { oneOf: ["xs", "sm", "md", "lg", "xl", "2xl", "icon"] } as const;

const size = fallback(prop("size"), get(context("ButtonGroup"), "size"), "md");
const label = get(provided("strings", "spinner"), "label");

export const button = blueprint({
  name: "Button",
  parts: {
    Button: {
      variantDescriptions: {
        variant:
          "Visual treatment of the button: solid, outline, ghost, soft or link, or `overlay` (white on a dark ground, for a button over a picture, whatever its color).",
        color:
          "Semantic color of the button, such as primary or destructive. `neutral` is the text's own.",
        shape:
          "`box` has the theme's corners. `round` is a pill, or a circle with `iconOnly`: 44, 64 and 68 pixels as `lg`, `xl` and `2xl`.",
        fullWidth: "Expands the button to the width of its container.",
      },
      childrenDescription: "Visible button label, icon or both.",
      tag: "button",
      class: [
        "wui-button",
        { class: "wui-button--xs", when: eq(size, "xs") },
        { class: "wui-button--sm", when: eq(size, "sm") },
        { class: "wui-button--lg", when: eq(size, "lg") },
        { class: "wui-button--xl", when: eq(size, "xl") },
        { class: "wui-button--2xl", when: eq(size, "2xl") },
        { class: "wui-button--icon", when: eq(size, "icon") },
        { class: "wui-button--icon-only", when: prop("iconOnly") },
        { class: "wui-button--dotted", when: prop("dot") },
        lineClass,
      ],
      // The stylesheet reads these where `at` gives a size (`data-at`).
      style: {
        "--wui-button-at-block": atSizeOf(size, "--wui-button-block"),
        "--wui-button-at-inline": atSizeOf(size, "--wui-button-inline"),
        "--wui-button-at-edge": atSizeOf(size, "--wui-button-edge"),
        "--wui-button-at-font": atSizeOf(size, "--wui-button-font"),
        "--wui-button-at-corner": atSizeOf(size, "--wui-button-corner"),
        "--wui-button-at-square": atSizeOf(size, "--wui-button-square"),
      },
      variants: {
        variant: {
          solid: "wui-button--solid",
          outline: "wui-button--outline",
          ghost: "wui-button--ghost",
          soft: "wui-button--soft",
          link: "wui-button--link",
          overlay: "wui-button--overlay",
        },
        color: {
          primary: "",
          neutral: "wui-button--neutral",
          destructive: "wui-button--destructive",
          success: "wui-button--success",
          warning: "wui-button--warning",
        },
        shape: { box: "", round: "wui-button--round" },
        fullWidth: { true: "wui-button--full-width", false: "" },
      },
      defaultVariants: { variant: "solid", color: "primary", shape: "box", fullWidth: false },
      props: {
        ...lineProp,
        size: {
          type: buttonSizes,
          description:
            "Its size. Default: its ButtonGroup's, else `md`. `xs` is drawn 32 pixels tall and takes a press over the full target.",
        },
        ...atSizeProp("ButtonAt"),
        disabled: {
          type: "boolean",
          description: "Out of reach: no press, and not in the tab order.",
        },
        dim: {
          type: "boolean",
          description:
            "Not possible for now, yet pressed and focused as ever: it is drawn faintly and says `aria-disabled`, and its press can tell why.",
        },
        loading: {
          type: "boolean",
          optional: true,
          description:
            "Shows a spinner while an action runs: the button keeps its name and its place in the tab order, takes no press, and says through the page's live region that it is loading.",
        },
        iconOnly: {
          type: "boolean",
          description:
            "Square padding, for a button that holds only an icon (give it `aria-label`).",
        },
        dot: {
          type: "boolean",
          description:
            "Whether its icon has a dot: something is new. Say so in its `aria-label` as well.",
        },
      },
      // With `asChild`, the consumer's element (a link) is the button: it keeps its own content,
      // and `data-disabled` dims it and takes its pointer events while it is out of reach.
      asChild: true,
      data: { variant: prop("variant"), size, disabled: or(prop("disabled"), prop("loading")) },
      // A button in a form does nothing to it unless it says so (`type="submit"`).
      defaults: { type: "button" },
      attrs: {
        "data-at": core("atSizes", prop("at")),
        disabled: prop("disabled"),
        "aria-busy": ifElse(prop("loading"), "true", none),
        "aria-disabled": ifElse(or(prop("disabled"), prop("loading"), prop("dim")), "true", none),
        "data-dim": ifElse(prop("dim"), "", none),
        "data-loading": ifElse(prop("loading"), "", none),
      },
      // A loading button does nothing, a form's submit included.
      refuse: { click: prop("loading") },
      effects: [
        // A button that may load has the page's live region ready beforehand, so that what it
        // says as it starts is read.
        { while: defined(prop("loading")), run: core("preparePageAnnouncer", page) },
        { rises: prop("loading"), run: core("announceOnPage", page, label) },
      ],
      children: [
        when(prop("loading"), [
          el("span", {
            class: ["wui-button-icon"],
            attrs: { "aria-hidden": "true" },
            children: [
              use("Spinner", {
                props: { size: ifElse(or(eq(size, "lg"), eq(size, "2xl")), "md", "sm"), label: "" },
              }),
            ],
          }),
        ]),
        // The icons are decoration, left out of the name: the name is the text, or `aria-label`
        // on a button that holds only an icon. What the consumer puts in the button is read.
        when(and(not(prop("loading")), slotted("startIcon")), [
          el("span", {
            class: ["wui-button-icon"],
            attrs: { "aria-hidden": "true" },
            children: [slot({ name: "startIcon" })],
          }),
        ]),
        el("span", { class: ["wui-button-label"], children: [slot()] }),
        when(slotted("endIcon"), [
          el("span", {
            class: ["wui-button-icon"],
            attrs: { "aria-hidden": "true" },
            children: [slot({ name: "endIcon" })],
          }),
        ]),
      ],
    },
  },
});
