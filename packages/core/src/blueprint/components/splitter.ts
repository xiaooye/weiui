/*
 * A splitter: panels side by side (or one above the other), a separator between each two. Each
 * panel declares its bounds as props; the splitter gathers them, in order, for Core
 * (`collect.by: "props"`). A separator resizes the panel before it, is named after it, and
 * controls it.
 */
import {
  asModel,
  asProp,
  blueprint,
  call,
  collected,
  el,
  eq,
  from,
  get,
  index,
  math,
  prop,
  service,
  slot,
  when,
} from "../format";

export const splitter = blueprint({
  name: "Splitter",
  controller: "Splitter",
  options: {
    panels: from(collected("SplitterPanel")),
    orientation: asProp({ default: "horizontal" }),
    sizes: asModel({ current: call("getSizes") }),
    // A drag is measured against the splitter's box; right to left, the axis runs the other way.
    measure: from(service("measureElement")),
    direction: from(service("readDirection")),
  },
  parts: {
    Splitter: {
      childrenDescription: "SplitterPanel parts arranged with draggable boundaries between them.",
      tag: "div",
      part: "root",
      class: [
        "wui-splitter",
        { class: "wui-splitter--vertical", when: eq(prop("orientation"), "vertical") },
      ],
      collect: {
        parts: ["SplitterPanel"],
        into: "panels",
        by: "props",
        fields: ["minSize", "maxSize", "defaultSize", "collapsible", "collapsedSize", "label"],
      },
    },
    SplitterPanel: {
      childrenDescription: "Content of the resizable panel.",
      description:
        "A panel of the splitter, and the separator after it (unless it is the last), which resizes it.",
      forward: "panel",
      props: {
        minSize: { type: "number", default: 10, description: "Its smallest size, in percent." },
        maxSize: { type: "number", default: 90, description: "Its largest size, in percent." },
        defaultSize: {
          type: "number",
          optional: true,
          description:
            "Its size at first, in percent; without one, it shares what the others leave.",
        },
        collapsible: {
          type: "boolean",
          description:
            "Enter or a double click on a separator beside it collapses it, and again restores it.",
        },
        collapsedSize: {
          type: "number",
          default: 0,
          description: "Its size collapsed, in percent.",
        },
        label: {
          type: "string",
          description:
            "Its name, which the separator after it takes; without one, the separator is named by the panel's content.",
        },
      },
      render: [
        el("div", {
          part: "panel",
          ref: "panel",
          args: [index],
          class: ["wui-splitter__panel"],
          children: [slot()],
        }),
        when(math("<", index, math("-", get(call("getSizes"), "length"), 1)), [
          el("div", {
            part: "handle",
            args: [index],
            class: ["wui-splitter__handle"],
            children: [el("div", { class: ["wui-splitter__handle-dot"], children: [] })],
          }),
        ]),
      ],
    },
  },
});
