/* Pieces more than one blueprint is built from: written once, as any other constant. */
import { SPACING_STEPS } from "../../spacing";
import {
  attr,
  call,
  context,
  core,
  defined,
  type Expr,
  el,
  element,
  eq,
  fallback,
  from,
  get,
  icon,
  ifElse,
  method,
  type Node,
  none,
  or,
  type PartSpec,
  prop,
  provided,
  rootAttr,
  rootProp,
  slot,
  slotted,
  text,
  when,
} from "../format";

/**
 * A name written on a part takes precedence as a whole: an inherited `aria-labelledby`
 * would otherwise silence the part's own `aria-label`. A description is independent.
 */
export const partNaming = {
  "aria-label": fallback(attr("aria-label"), rootAttr("aria-label")),
  "aria-labelledby": fallback(
    attr("aria-labelledby"),
    ifElse(defined(attr("aria-label")), none, rootAttr("aria-labelledby")),
  ),
  "aria-describedby": fallback(attr("aria-describedby"), rootAttr("aria-describedby")),
};

/** A control rendered inside the root has no separate part props. */
export const rootNaming = {
  "aria-label": attr("aria-label"),
  "aria-labelledby": attr("aria-labelledby"),
  "aria-describedby": attr("aria-describedby"),
};

/** A close button: content of its own names it; an empty one is named "Close" by Core. */
export const closeButton = (component: string): PartSpec => ({
  childrenDescription: "Custom close-button content; defaults to the standard close icon.",
  tag: "button",
  part: "close",
  class: [`wui-${component}__close`],
  args: [{ label: ifElse(slotted(), null, none) }],
  asChild: true,
  children: [slot({ fallback: [icon("close")] })],
});

/** What an overlay's root gives its slot: whether it is open, and how to close it. */
export const openScope = { open: call("isOpen"), close: method("close") };

/** The `label` prop of a control the default slot can label instead. */
export const labelProp = {
  label: {
    type: "string",
    description: "The visible label; the default slot can stand in for it.",
  },
} as const;

/**
 * A choice's native checkbox input (Checkbox, Switch): Core's `getInputProps`, kept in step with
 * the controller as the browser toggles it, and put back as its form resets.
 */
export const choiceInput = (component: string, parts: Readonly<Record<string, Expr>> = {}): Node =>
  el("input", {
    part: "control",
    method: "getInputProps",
    // The IDs the consumer gave first (`aria-describedby`); the field's follow, from Core.
    args: [{ ...parts, describedBy: { before: attr("aria-describedby") } }],
    ref: "input",
    class: [`wui-${component}__input`],
    children: [],
    properties: {
      checked: call("isChecked"),
      // The mixed state is a property of the input, not an attribute.
      indeterminate: call("isIndeterminate"),
      defaultChecked: prop("defaultChecked"),
    },
    // The browser's own reset would put the input back to the first state: Core sets it to the
    // choice's after the controller's reset (an owner-held state stays).
    formReset: core(
      "resetChoiceInput",
      method("reset"),
      method("isChecked"),
      method("isIndeterminate"),
      element("input"),
    ),
  });

/** The field a choice sits in (Checkbox, Switch): its control ID, state and describing IDs. */
export const choiceField = from(context("Field"));

/** A choice's label, while there is one: the default slot, or the `label` prop. */
export const choiceLabel = (component: string, scope: Readonly<Record<string, Expr>>): Node =>
  when(or(slotted(), defined(prop("label"))), [
    el("label", {
      part: "label",
      class: [`wui-${component}__label`, ...wrapClasses],
      children: [slot({ scope, fallback: [text(prop("label"))] })],
    }),
  ]);

/** A listbox's item (Select, Combobox): its props come from its place among the declared items. */
export const listboxItem = (component: string): PartSpec => ({
  childrenDescription: "Visible label and supporting content of the option.",
  tag: "div",
  part: "item",
  class: [`wui-${component}__item`],
  args: [call("indexOf", prop("value"))],
  props: {
    value: { type: "string", required: true, description: "The option's value." },
    disabled: {
      type: "boolean",
      description: "Out of reach: the arrows pass over it, and a click chooses nothing.",
    },
  },
});

/** A hidden input that carries a listbox's value in a form, while it has a `name`. */
export const hiddenInput: Node = when(defined(prop("name")), [
  el("input", {
    part: "hiddenInput",
    args: [prop("name"), prop("required"), prop("disabled")],
    attrs: { form: prop("form") },
    children: [],
  }),
]);

/** The props of a listbox's root that its form needs. */
export const formProps = {
  name: {
    type: "string",
    description: "The name the value is submitted under with a form: a hidden input carries it.",
  },
  required: { type: "boolean", description: "The form is invalid while no value is chosen." },
  form: {
    type: "string",
    description: "The ID of the form the value is submitted with, when not the one it is in.",
  },
} as const;

/**
 * The props of an anchored overlay's root that place it (Popover, Tooltip, Menu): the side of its
 * trigger it opens on, where it lines up along that side, and its gap to the trigger.
 */
export const placementProps = (defaults: {
  readonly side: string;
  readonly align: string;
  readonly offset: number;
}) =>
  ({
    side: {
      type: { oneOf: ["top", "bottom", "start", "end", "left", "right"] },
      default: defaults.side,
      description:
        "The side of its trigger it opens on; `start` and `end` follow the writing direction.",
    },
    align: {
      type: { oneOf: ["start", "center", "end"] },
      default: defaults.align,
      description: "Where it lines up along that side.",
    },
    offset: {
      type: "number",
      default: defaults.offset,
      description: "The gap between the trigger and it, in pixels.",
    },
  }) as const;

/** The layer options that follow the root's placement props. */
export const placedBy = {
  sideFrom: rootProp("side"),
  alignFrom: rootProp("align"),
  offsetFrom: rootProp("offset"),
};

/** An overlay's arrow: a square the layer turns and places on the edge facing the trigger. */
export const arrowPart = (component: string): PartSpec => ({
  description: "An arrow on the edge that faces the trigger, pointing at its middle.",
  tag: "span",
  part: "arrow",
  class: [`wui-${component}__arrow`],
  props: { size: { type: "number", default: 8, description: "Its size, in pixels." } },
  attrs: { "data-arrow-size": prop("size") },
  children: [],
});

/** A shortcut (`"mod+k"`) as this platform writes it, in the locale's key names: `text` or `label`. */
export const shortcutShown = (shortcut: Expr, key: "text" | "label") =>
  get(
    core(
      "formatShortcut",
      shortcut,
      provided("platform"),
      provided("strings", "kbd"),
      provided("format"),
    ),
    key,
  );

/**
 * A shortcut hint at the end of an item (a menu's, a command's): a definition (`"mod+k"`) shown for the
 * platform, with every key named for a reader; any other text as it is.
 */
export const shortcutHint = (className: string, shortcut: Expr = prop("shortcut")): Node =>
  when(defined(shortcut), [
    el("span", {
      class: [className],
      children: [
        when(
          core("isShortcutDefinition", shortcut),
          [
            el("span", {
              attrs: { "aria-hidden": "true" },
              children: [text(shortcutShown(shortcut, "text"))],
            }),
            el("span", {
              class: ["wui-sr-only"],
              children: [text(shortcutShown(shortcut, "label"))],
            }),
          ],
          [text(shortcut)],
        ),
      ],
    }),
  ]);

/** The `shortcut` prop of an item that shows a hint. */
export const shortcutProp = {
  shortcut: {
    type: "string",
    description:
      'A keyboard shortcut hint at the end of the item: `"mod+k"` shows as ⌘K or Ctrl+K, other text as it is.',
  },
} as const;

/*
 * Layout: the values of CSS's own layout properties, as the specifications define them, for the
 * layout components (Stack and StackItem, Grid and GridItem). Each value is written as a
 * `data-*` attribute that `@weiui/css` selects, so every runtime shares one stylesheet and an
 * element's layout holds before its script runs. `layout.test.ts` holds these lists to the tokens
 * and to the stylesheet.
 */

/** The spacing scale's steps (`--wui-spacing-<step>`). */
export const spacingSteps = SPACING_STEPS;

/**
 * `justify-content` in a flex container (CSS Box Alignment §5.1): `normal`, the content
 * distributions but `stretch` (in flexbox it is `flex-start`), the content positions. Not `left` /
 * `right` (physical), nor the `safe` / `unsafe` overflow positions.
 */
export const flexJustifyContent = [
  "normal",
  "start",
  "end",
  "center",
  "flex-start",
  "flex-end",
  "space-between",
  "space-around",
  "space-evenly",
] as const;

/** `align-items` (CSS Box Alignment §6.3): `normal`, `stretch`, the baselines, the self positions. */
export const flexAlignItems = [
  "normal",
  "stretch",
  "start",
  "end",
  "center",
  "self-start",
  "self-end",
  "flex-start",
  "flex-end",
  "baseline",
  "first baseline",
  "last baseline",
] as const;

/** `align-content` (CSS Box Alignment §5.1): `normal`, the content distributions and positions. */
export const flexAlignContent = [
  "normal",
  "start",
  "end",
  "center",
  "flex-start",
  "flex-end",
  "stretch",
  "space-between",
  "space-around",
  "space-evenly",
] as const;

/** `align-self` (CSS Box Alignment §6.1): `auto` (its container's `align-items`), then the same. */
export const flexAlignSelf = ["auto", ...flexAlignItems] as const;

/**
 * The padding of a layout container along each axis. Two steps a side make more pairs than a
 * stylesheet lists, so each is an inline style of its one property (`spacingInset`).
 */
const insetProp = (property: string, start: string, end: string) =>
  ({
    type: { core: "SpacingInset" },
    description: `The room between its edges and its items, CSS \`${property}\`: a step of the spacing scale for both sides, or two for its ${start} and its ${end} (\`[5, 2.5]\`; as an attribute, \`"5 2.5"\`).`,
  }) as const;

export const insetProps = {
  paddingInline: insetProp("padding-inline", "start", "end"),
  paddingBlock: insetProp("padding-block", "top", "bottom"),
};

/** The padding of a layout container, and what `at` makes of it by the size of the room. */
export const insetStyle = {
  "padding-inline": core("atInset", prop("at"), "paddingInline", prop("paddingInline")),
  "padding-block": core("atInset", prop("at"), "paddingBlock", prop("paddingBlock")),
};

/** The gaps `at` gives by the size of the room; the stylesheet has the component's own. */
export const gapStyle = {
  "row-gap": core("atGap", prop("at"), "rowGap", prop("rowGap"), prop("gap")),
  "column-gap": core("atGap", prop("at"), "columnGap", prop("columnGap"), prop("gap")),
};

/** One keyword property that `at` may set, over the component's own prop of the same name. */
export const atWord = (name: string, initial: string) =>
  core("atValue", prop("at"), name, prop(name), initial);

/** The `at` of a layout component: its props by the size of the room (`rooms.ts`). */
export const atProp = (type: string, sets: string) =>
  ({
    at: {
      type: { core: type },
      description: `Its props by the size of the room it stands in (the shell's content or pane, a dialog, a drawer, or \`data-wui-room\`; the window outside them): \`xs\` from 400px, \`sm\` 640, \`md\` 768, \`lg\` 1024, \`xl\` 1280, \`2xl\` 1536, \`3xl\` 2048. A size applies from its width up; what it leaves unset comes from the next smaller one, then from the component's own props. It may set ${sets}.`,
    },
  }) as const;

export const atAttrs = { "data-at": core("atSizes", prop("at")) };

/** The `at` of a component whose size it may set, and the value of a token of its sizes. */
export const atSizeProp = (type: string) => atProp(type, "`size`");
export const atSizeOf = (size: Expr, token: string) => core("atSize", prop("at"), size, token);

/** The room between its edges and what it holds, a step of the spacing scale. */
export const roomProp = {
  padding: {
    type: { oneOf: [...spacingSteps] },
    description:
      "The room between its edges and what it holds, on every side: a step of the spacing scale (`--wui-spacing-<step>`). Unset: its own.",
  },
} as const;
export const roomStyle = { padding: core("spacingInset", prop("padding")) };

/** The `lines` of a text (Text, Heading): the class that cuts it, and how many are left. */
export const linesProp = {
  lines: {
    type: "number",
    description:
      "The most lines it shows. What does not fit ends in an ellipsis; a screen reader, a search of the page and a copy still have all of it.",
  },
} as const;
export const linesClass = { class: "wui-lines", when: defined(prop("lines")) };
export const linesStyle = { "--wui-lines": prop("lines") };

/** No padding of its own, for content that brings its own or reaches the edges. */
export const paddingProp = {
  padding: {
    type: { oneOf: ["none"] },
    description: "`none`: it has no padding of its own, for content that brings its own.",
  },
} as const;
export const paddingClass = { class: "wui-p-0", when: eq(prop("padding"), "none") };

/** A label kept to one line (Button, BreadcrumbItem), as a Text's `lines`. */
export const lineProp = {
  lines: {
    type: { oneOf: [1] },
    description:
      "`1`: its label stays on one line, and ends in an ellipsis where there is no room for it.",
  },
} as const;
export const lineClass = { class: "wui-truncate", when: defined(prop("lines")) };

/** How a text (Text, Heading) breaks its lines, and the side they are set on. */
export const settingProps = {
  wrap: {
    type: { oneOf: ["anywhere", "pre-wrap"] },
    description:
      "How it breaks: `anywhere` also inside a word that is too long for the line (an address, a file name); `pre-wrap` keeps its own line breaks and spaces. Unset: between words.",
  },
  align: {
    type: { oneOf: ["start", "center", "end"] },
    description: "The side its lines are set on, in the direction of the text.",
  },
} as const;
export const wrapClasses = [
  { class: "wui-wrap-anywhere", when: eq(prop("wrap"), "anywhere") },
  { class: "wui-wrap-pre", when: eq(prop("wrap"), "pre-wrap") },
];
export const settingClasses = [
  ...wrapClasses,
  { class: "wui-text-start", when: eq(prop("align"), "start") },
  { class: "wui-text-center", when: eq(prop("align"), "center") },
  { class: "wui-text-end", when: eq(prop("align"), "end") },
];

/** `flex-basis` (CSS Flexbox §7.3.3): the keywords, then a step of the spacing scale. */
export const flexBasis = [
  "auto",
  "content",
  "max-content",
  "min-content",
  "fit-content",
  ...spacingSteps,
] as const;

/*
 * Grid's alignment (CSS Box Alignment as CSS Grid Layout applies it). In a grid `flex-start` /
 * `flex-end` are only `start` / `end` again, and so are left out; so are `left` / `right`
 * (physical), `legacy`, and the `safe` / `unsafe` overflow positions.
 */

/**
 * `justify-items` and `align-items` in a grid (CSS Box Alignment §6.2, §6.3): `normal`, `stretch`,
 * the baselines, the self positions.
 */
export const gridItemsAlignment = [
  "normal",
  "stretch",
  "start",
  "end",
  "center",
  "self-start",
  "self-end",
  "baseline",
  "first baseline",
  "last baseline",
] as const;

/** `justify-self` and `align-self` of a grid item (CSS Box Alignment §6.1): `auto`, then the same. */
export const gridSelfAlignment = ["auto", ...gridItemsAlignment] as const;

/**
 * `justify-content` and `align-content` in a grid (CSS Box Alignment §5.1): `normal`, the content
 * positions, the content distributions — `stretch` too, which grows the `auto` tracks.
 */
export const gridContentAlignment = [
  "normal",
  "start",
  "end",
  "center",
  "stretch",
  "space-between",
  "space-around",
  "space-evenly",
] as const;

/** `grid-auto-flow` (CSS Grid Layout §7.7): `[ row | column ] || dense`, written in that order. */
export const gridAutoFlow = ["row", "column", "dense", "row dense", "column dense"] as const;
