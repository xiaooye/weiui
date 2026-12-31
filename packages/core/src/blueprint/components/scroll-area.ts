/*
 * A part of the page that scrolls by itself: what a page, a pane or a strip of pictures stands in.
 * What scrolls lies inside its own element, and what it holds inside that: over it stand the two
 * buttons of an area that scrolls along the line, and the sign that something new was asked for.
 */
import {
  and,
  asProp,
  attr,
  blueprint,
  call,
  core,
  defined,
  el,
  element,
  emit,
  eq,
  fallback,
  from,
  icon,
  not,
  or,
  prop,
  slot,
  state,
  string,
  use,
  when,
} from "../format";
import { spacingSteps } from "./shared";

/**
 * A button at one end, for a mouse: a finger and the keyboard scroll the area itself. The
 * stylesheet turns the icon the way it scrolls.
 */
const control = (part: "previous" | "next") =>
  el("button", {
    part,
    class: ["wui-scroll-area__control", `wui-scroll-area__control--${part}`],
    attrs: { "aria-label": string("scrollArea", part) },
    children: [icon("chevron-left")],
  });

/** An area along the line whose items it sets apart itself. */
const lane = and(eq(prop("axis"), "x"), or(defined(prop("gap")), defined(prop("itemWidth"))));

export const scrollArea = blueprint({
  name: "ScrollArea",
  controller: "ScrollArea",
  options: {
    axis: asProp(),
    // The `label` prop, or an `aria-label` written on it.
    label: from(fallback(prop("label"), attr("aria-label"))),
    labelledBy: from(attr("aria-labelledby")),
    restoreKey: asProp(),
    anchor: asProp(),
    onAnchor: from(emit("anchor")),
    pull: asProp(),
    // Its promise says how long the sign stays: a prop in every runtime, not only an event.
    onPull: asProp({ event: "pull-down" }),
    onReachEnd: from(emit("reachEnd")),
    reachMargin: asProp(),
    lane: from(lane),
    follow: asProp(),
    onFollowChange: from(emit("followChange")),
  },
  parts: {
    ScrollArea: {
      childrenDescription:
        "What scrolls: anything, or a VirtualList. An item marked `data-keep` with its ID is one the area knows its reader by.",
      description:
        "A part of the page that scrolls by itself. It fills the height it is given, and remembers which item its reader was at.",
      tag: "div",
      part: "root",
      class: [
        "wui-scroll-area",
        {
          class: "wui-scroll-area--fill",
          when: not(or(eq(prop("axis"), "x"), defined(prop("maxHeight")))),
        },
        { class: "wui-scroll-area--bounded", when: defined(prop("maxHeight")) },
        {
          class: "wui-scroll-area--controls",
          when: and(prop("controls"), eq(prop("axis"), "x")),
        },
        { class: "wui-scroll-area--lane", when: lane },
        {
          class: "wui-scroll-area--align-{align}",
          when: and(lane, not(eq(prop("align"), "stretch"))),
        },
        {
          class: "wui-scroll-area--sparing",
          when: and(lane, defined(prop("itemHeight")), defined(prop("itemWidth"))),
        },
        { class: "wui-scroll-area--fade", when: prop("fade") },
        { class: "wui-scroll-area--gutter", when: prop("gutter") },
        "wui-scroll-area--snap-{snap}",
      ],
      props: {
        label: {
          type: "string",
          description:
            "What it holds. A screen reader finds an area with a name as a region of the page.",
        },
        inset: {
          type: { core: "SpacingInset" },
          description:
            'The room between its sides and what it holds: a step of the spacing scale for both, or two for its start and its end (`[5, 2.5]`; as an attribute, `"5 2.5"`). The scroll bar stays at the edge.',
        },
        gap: {
          type: { oneOf: [...spacingSteps] },
          description:
            'With `axis="x"`, a lane: its children stand side by side, this far apart (a step of the spacing scale), and the arrow keys go from one to the next.',
        },
        insetBlock: {
          type: { core: "SpacingInset" },
          description:
            "The room over and under the items of a lane, a step of the spacing scale or two: for their shadows and focus rings, which are cut at its edge.",
        },
        align: {
          type: { oneOf: ["start", "center", "end", "stretch"] },
          default: "stretch",
          description:
            "How the items of a lane stand beside each other: as tall as the tallest, or not.",
        },
        itemHeight: {
          type: "string | number",
          description:
            "With itemWidth, about how tall the items of a lane are, pixels or a CSS length: those out of sight are then left undrawn and keep that room, so that a long lane costs what a short one does and its height is steady.",
        },
        itemWidth: {
          type: "string | number",
          description:
            "How wide each item of a lane is: pixels, or a CSS length (`80cqi` is 80% of the area, `min(80cqi, 18rem)` at most 18rem). Default: each as wide as it is.",
        },
        maxHeight: {
          type: "string | number",
          description:
            "Its height is that of what it holds, up to this: pixels, or a CSS length. Default: it fills what it stands in.",
        },
        fade: {
          type: "boolean",
          description: "Whether what goes on past an edge fades out towards it.",
        },
        fadeSize: {
          type: { oneOf: [...spacingSteps] },
          description:
            "How far from the edge it begins to fade: a step of the spacing scale. Default: 1.5rem at the top and the bottom; along the line a quarter of the area, 7rem at most.",
        },
        gutter: {
          type: "boolean",
          description:
            "Whether it keeps the room of its scroll bar where nothing is left to scroll, so that what it holds stays where it is as it becomes longer or shorter.",
        },
        snap: {
          type: { oneOf: ["start", "center"] },
          description:
            "Where it comes to rest: `start` with an item at its start; `center` with one of its children at a time, each as large as the view, and no scroll bar.",
        },
        controls: {
          type: "boolean",
          description:
            "Whether an area that scrolls along the line has a button at each end, for a mouse.",
        },
      },
      events: ["anchor", "reachEnd", "followChange"],
      // What the consumer writes on it goes to what scrolls, and so does its reference.
      forward: "viewport",
      style: {
        "--wui-scroll-area-inset": core("spacingInset", prop("inset")),
        "--wui-scroll-area-fade-size": core("spacingInset", prop("fadeSize")),
        "max-block-size": core("cssLength", prop("maxHeight")),
        "--wui-scroll-area-gap": core("spacingInset", prop("gap")),
        "--wui-scroll-area-item": core("cssLength", prop("itemWidth")),
        "--wui-scroll-area-item-height": core("cssLength", prop("itemHeight")),
        "--wui-scroll-area-inset-block": core("spacingInset", prop("insetBlock")),
      },
      effects: [
        {
          while: true,
          beforePaint: true,
          run: call("observe", element("viewport"), element("content")),
        },
        { follows: call("getRules"), beforePaint: true, run: call("sync") },
      ],
      children: [
        el("div", {
          part: "viewport",
          ref: "viewport",
          class: ["wui-scroll-area__viewport"],
          children: [
            el("div", {
              part: "content",
              ref: "content",
              class: ["wui-scroll-area__content"],
              children: [slot()],
            }),
          ],
        }),
        when(and(prop("controls"), eq(prop("axis"), "x")), [control("previous"), control("next")]),
        when(not(eq(state("refresh"), "none")), [
          el("div", {
            part: "refresh",
            class: ["wui-scroll-area__refresh"],
            children: [use("Spinner")],
          }),
        ]),
      ],
    },
  },
});
