// Generated from packages/core/src/blueprint/components/stack.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated 2b2c0969749b3092
import { defineStack } from "../../stack";
import { familyTests } from "../run";
import { visualTests } from "../visual";

familyTests("Stack");
visualTests("Stack", defineStack, {
  props: {
    direction: ["direction", "column"],
    wrap: ["wrap", "nowrap"],
    gap: ["gap", null],
    rowGap: ["row-gap", null],
    columnGap: ["column-gap", null],
    paddingInline: ["padding-inline", null],
    paddingBlock: ["padding-block", null],
    justifyContent: ["justify-content", null],
    alignItems: ["align-items", null],
    alignContent: ["align-content", null],
    at: ["at", null],
    inline: ["inline", null],
    tone: ["tone", null],
  },
  cases: [
    {
      attributes: {},
      written: {
        classes: ["wui-stack"],
        attributes: {
          "data-wui-component": "stack",
          "data-part": "root",
          "data-direction": "column",
          "data-wrap": "nowrap",
        },
        style: {},
      },
    },
    {
      attributes: { direction: "row" },
      written: {
        classes: ["wui-stack"],
        attributes: {
          "data-wui-component": "stack",
          "data-part": "root",
          "data-direction": "row",
          "data-wrap": "nowrap",
        },
        style: {},
      },
    },
    {
      attributes: { direction: "row-reverse" },
      written: {
        classes: ["wui-stack"],
        attributes: {
          "data-wui-component": "stack",
          "data-part": "root",
          "data-direction": "row-reverse",
          "data-wrap": "nowrap",
        },
        style: {},
      },
    },
    {
      attributes: { direction: "column" },
      written: {
        classes: ["wui-stack"],
        attributes: {
          "data-wui-component": "stack",
          "data-part": "root",
          "data-direction": "column",
          "data-wrap": "nowrap",
        },
        style: {},
      },
    },
    {
      attributes: { direction: "column-reverse" },
      written: {
        classes: ["wui-stack"],
        attributes: {
          "data-wui-component": "stack",
          "data-part": "root",
          "data-direction": "column-reverse",
          "data-wrap": "nowrap",
        },
        style: {},
      },
    },
    {
      attributes: { wrap: "nowrap" },
      written: {
        classes: ["wui-stack"],
        attributes: {
          "data-wui-component": "stack",
          "data-part": "root",
          "data-direction": "column",
          "data-wrap": "nowrap",
        },
        style: {},
      },
    },
    {
      attributes: { wrap: "wrap" },
      written: {
        classes: ["wui-stack"],
        attributes: {
          "data-wui-component": "stack",
          "data-part": "root",
          "data-direction": "column",
          "data-wrap": "wrap",
        },
        style: {},
      },
    },
    {
      attributes: { wrap: "wrap-reverse" },
      written: {
        classes: ["wui-stack"],
        attributes: {
          "data-wui-component": "stack",
          "data-part": "root",
          "data-direction": "column",
          "data-wrap": "wrap-reverse",
        },
        style: {},
      },
    },
    {
      attributes: { gap: "0" },
      written: {
        classes: ["wui-stack"],
        attributes: {
          "data-wui-component": "stack",
          "data-part": "root",
          "data-direction": "column",
          "data-wrap": "nowrap",
          "data-gap": "0",
        },
        style: {},
      },
    },
    {
      attributes: { gap: "0.5" },
      written: {
        classes: ["wui-stack"],
        attributes: {
          "data-wui-component": "stack",
          "data-part": "root",
          "data-direction": "column",
          "data-wrap": "nowrap",
          "data-gap": "0.5",
        },
        style: {},
      },
    },
    {
      attributes: { gap: "1" },
      written: {
        classes: ["wui-stack"],
        attributes: {
          "data-wui-component": "stack",
          "data-part": "root",
          "data-direction": "column",
          "data-wrap": "nowrap",
          "data-gap": "1",
        },
        style: {},
      },
    },
    {
      attributes: { gap: "1.5" },
      written: {
        classes: ["wui-stack"],
        attributes: {
          "data-wui-component": "stack",
          "data-part": "root",
          "data-direction": "column",
          "data-wrap": "nowrap",
          "data-gap": "1.5",
        },
        style: {},
      },
    },
    {
      attributes: { gap: "2" },
      written: {
        classes: ["wui-stack"],
        attributes: {
          "data-wui-component": "stack",
          "data-part": "root",
          "data-direction": "column",
          "data-wrap": "nowrap",
          "data-gap": "2",
        },
        style: {},
      },
    },
    {
      attributes: { gap: "2.5" },
      written: {
        classes: ["wui-stack"],
        attributes: {
          "data-wui-component": "stack",
          "data-part": "root",
          "data-direction": "column",
          "data-wrap": "nowrap",
          "data-gap": "2.5",
        },
        style: {},
      },
    },
    {
      attributes: { gap: "3" },
      written: {
        classes: ["wui-stack"],
        attributes: {
          "data-wui-component": "stack",
          "data-part": "root",
          "data-direction": "column",
          "data-wrap": "nowrap",
          "data-gap": "3",
        },
        style: {},
      },
    },
    {
      attributes: { gap: "3.5" },
      written: {
        classes: ["wui-stack"],
        attributes: {
          "data-wui-component": "stack",
          "data-part": "root",
          "data-direction": "column",
          "data-wrap": "nowrap",
          "data-gap": "3.5",
        },
        style: {},
      },
    },
    {
      attributes: { gap: "4" },
      written: {
        classes: ["wui-stack"],
        attributes: {
          "data-wui-component": "stack",
          "data-part": "root",
          "data-direction": "column",
          "data-wrap": "nowrap",
          "data-gap": "4",
        },
        style: {},
      },
    },
    {
      attributes: { gap: "5" },
      written: {
        classes: ["wui-stack"],
        attributes: {
          "data-wui-component": "stack",
          "data-part": "root",
          "data-direction": "column",
          "data-wrap": "nowrap",
          "data-gap": "5",
        },
        style: {},
      },
    },
    {
      attributes: { gap: "6" },
      written: {
        classes: ["wui-stack"],
        attributes: {
          "data-wui-component": "stack",
          "data-part": "root",
          "data-direction": "column",
          "data-wrap": "nowrap",
          "data-gap": "6",
        },
        style: {},
      },
    },
    {
      attributes: { gap: "8" },
      written: {
        classes: ["wui-stack"],
        attributes: {
          "data-wui-component": "stack",
          "data-part": "root",
          "data-direction": "column",
          "data-wrap": "nowrap",
          "data-gap": "8",
        },
        style: {},
      },
    },
    {
      attributes: { gap: "10" },
      written: {
        classes: ["wui-stack"],
        attributes: {
          "data-wui-component": "stack",
          "data-part": "root",
          "data-direction": "column",
          "data-wrap": "nowrap",
          "data-gap": "10",
        },
        style: {},
      },
    },
    {
      attributes: { gap: "12" },
      written: {
        classes: ["wui-stack"],
        attributes: {
          "data-wui-component": "stack",
          "data-part": "root",
          "data-direction": "column",
          "data-wrap": "nowrap",
          "data-gap": "12",
        },
        style: {},
      },
    },
    {
      attributes: { gap: "16" },
      written: {
        classes: ["wui-stack"],
        attributes: {
          "data-wui-component": "stack",
          "data-part": "root",
          "data-direction": "column",
          "data-wrap": "nowrap",
          "data-gap": "16",
        },
        style: {},
      },
    },
    {
      attributes: { gap: "20" },
      written: {
        classes: ["wui-stack"],
        attributes: {
          "data-wui-component": "stack",
          "data-part": "root",
          "data-direction": "column",
          "data-wrap": "nowrap",
          "data-gap": "20",
        },
        style: {},
      },
    },
    {
      attributes: { gap: "24" },
      written: {
        classes: ["wui-stack"],
        attributes: {
          "data-wui-component": "stack",
          "data-part": "root",
          "data-direction": "column",
          "data-wrap": "nowrap",
          "data-gap": "24",
        },
        style: {},
      },
    },
    {
      attributes: { "row-gap": "0" },
      written: {
        classes: ["wui-stack"],
        attributes: {
          "data-wui-component": "stack",
          "data-part": "root",
          "data-direction": "column",
          "data-wrap": "nowrap",
          "data-row-gap": "0",
        },
        style: {},
      },
    },
    {
      attributes: { "row-gap": "0.5" },
      written: {
        classes: ["wui-stack"],
        attributes: {
          "data-wui-component": "stack",
          "data-part": "root",
          "data-direction": "column",
          "data-wrap": "nowrap",
          "data-row-gap": "0.5",
        },
        style: {},
      },
    },
    {
      attributes: { "row-gap": "1" },
      written: {
        classes: ["wui-stack"],
        attributes: {
          "data-wui-component": "stack",
          "data-part": "root",
          "data-direction": "column",
          "data-wrap": "nowrap",
          "data-row-gap": "1",
        },
        style: {},
      },
    },
    {
      attributes: { "row-gap": "1.5" },
      written: {
        classes: ["wui-stack"],
        attributes: {
          "data-wui-component": "stack",
          "data-part": "root",
          "data-direction": "column",
          "data-wrap": "nowrap",
          "data-row-gap": "1.5",
        },
        style: {},
      },
    },
    {
      attributes: { "row-gap": "2" },
      written: {
        classes: ["wui-stack"],
        attributes: {
          "data-wui-component": "stack",
          "data-part": "root",
          "data-direction": "column",
          "data-wrap": "nowrap",
          "data-row-gap": "2",
        },
        style: {},
      },
    },
    {
      attributes: { "row-gap": "2.5" },
      written: {
        classes: ["wui-stack"],
        attributes: {
          "data-wui-component": "stack",
          "data-part": "root",
          "data-direction": "column",
          "data-wrap": "nowrap",
          "data-row-gap": "2.5",
        },
        style: {},
      },
    },
    {
      attributes: { "row-gap": "3" },
      written: {
        classes: ["wui-stack"],
        attributes: {
          "data-wui-component": "stack",
          "data-part": "root",
          "data-direction": "column",
          "data-wrap": "nowrap",
          "data-row-gap": "3",
        },
        style: {},
      },
    },
    {
      attributes: { "row-gap": "3.5" },
      written: {
        classes: ["wui-stack"],
        attributes: {
          "data-wui-component": "stack",
          "data-part": "root",
          "data-direction": "column",
          "data-wrap": "nowrap",
          "data-row-gap": "3.5",
        },
        style: {},
      },
    },
    {
      attributes: { "row-gap": "4" },
      written: {
        classes: ["wui-stack"],
        attributes: {
          "data-wui-component": "stack",
          "data-part": "root",
          "data-direction": "column",
          "data-wrap": "nowrap",
          "data-row-gap": "4",
        },
        style: {},
      },
    },
    {
      attributes: { "row-gap": "5" },
      written: {
        classes: ["wui-stack"],
        attributes: {
          "data-wui-component": "stack",
          "data-part": "root",
          "data-direction": "column",
          "data-wrap": "nowrap",
          "data-row-gap": "5",
        },
        style: {},
      },
    },
    {
      attributes: { "row-gap": "6" },
      written: {
        classes: ["wui-stack"],
        attributes: {
          "data-wui-component": "stack",
          "data-part": "root",
          "data-direction": "column",
          "data-wrap": "nowrap",
          "data-row-gap": "6",
        },
        style: {},
      },
    },
    {
      attributes: { "row-gap": "8" },
      written: {
        classes: ["wui-stack"],
        attributes: {
          "data-wui-component": "stack",
          "data-part": "root",
          "data-direction": "column",
          "data-wrap": "nowrap",
          "data-row-gap": "8",
        },
        style: {},
      },
    },
    {
      attributes: { "row-gap": "10" },
      written: {
        classes: ["wui-stack"],
        attributes: {
          "data-wui-component": "stack",
          "data-part": "root",
          "data-direction": "column",
          "data-wrap": "nowrap",
          "data-row-gap": "10",
        },
        style: {},
      },
    },
    {
      attributes: { "row-gap": "12" },
      written: {
        classes: ["wui-stack"],
        attributes: {
          "data-wui-component": "stack",
          "data-part": "root",
          "data-direction": "column",
          "data-wrap": "nowrap",
          "data-row-gap": "12",
        },
        style: {},
      },
    },
    {
      attributes: { "row-gap": "16" },
      written: {
        classes: ["wui-stack"],
        attributes: {
          "data-wui-component": "stack",
          "data-part": "root",
          "data-direction": "column",
          "data-wrap": "nowrap",
          "data-row-gap": "16",
        },
        style: {},
      },
    },
    {
      attributes: { "row-gap": "20" },
      written: {
        classes: ["wui-stack"],
        attributes: {
          "data-wui-component": "stack",
          "data-part": "root",
          "data-direction": "column",
          "data-wrap": "nowrap",
          "data-row-gap": "20",
        },
        style: {},
      },
    },
    {
      attributes: { "row-gap": "24" },
      written: {
        classes: ["wui-stack"],
        attributes: {
          "data-wui-component": "stack",
          "data-part": "root",
          "data-direction": "column",
          "data-wrap": "nowrap",
          "data-row-gap": "24",
        },
        style: {},
      },
    },
    {
      attributes: { "column-gap": "0" },
      written: {
        classes: ["wui-stack"],
        attributes: {
          "data-wui-component": "stack",
          "data-part": "root",
          "data-direction": "column",
          "data-wrap": "nowrap",
          "data-column-gap": "0",
        },
        style: {},
      },
    },
    {
      attributes: { "column-gap": "0.5" },
      written: {
        classes: ["wui-stack"],
        attributes: {
          "data-wui-component": "stack",
          "data-part": "root",
          "data-direction": "column",
          "data-wrap": "nowrap",
          "data-column-gap": "0.5",
        },
        style: {},
      },
    },
    {
      attributes: { "column-gap": "1" },
      written: {
        classes: ["wui-stack"],
        attributes: {
          "data-wui-component": "stack",
          "data-part": "root",
          "data-direction": "column",
          "data-wrap": "nowrap",
          "data-column-gap": "1",
        },
        style: {},
      },
    },
    {
      attributes: { "column-gap": "1.5" },
      written: {
        classes: ["wui-stack"],
        attributes: {
          "data-wui-component": "stack",
          "data-part": "root",
          "data-direction": "column",
          "data-wrap": "nowrap",
          "data-column-gap": "1.5",
        },
        style: {},
      },
    },
    {
      attributes: { "column-gap": "2" },
      written: {
        classes: ["wui-stack"],
        attributes: {
          "data-wui-component": "stack",
          "data-part": "root",
          "data-direction": "column",
          "data-wrap": "nowrap",
          "data-column-gap": "2",
        },
        style: {},
      },
    },
    {
      attributes: { "column-gap": "2.5" },
      written: {
        classes: ["wui-stack"],
        attributes: {
          "data-wui-component": "stack",
          "data-part": "root",
          "data-direction": "column",
          "data-wrap": "nowrap",
          "data-column-gap": "2.5",
        },
        style: {},
      },
    },
    {
      attributes: { "column-gap": "3" },
      written: {
        classes: ["wui-stack"],
        attributes: {
          "data-wui-component": "stack",
          "data-part": "root",
          "data-direction": "column",
          "data-wrap": "nowrap",
          "data-column-gap": "3",
        },
        style: {},
      },
    },
    {
      attributes: { "column-gap": "3.5" },
      written: {
        classes: ["wui-stack"],
        attributes: {
          "data-wui-component": "stack",
          "data-part": "root",
          "data-direction": "column",
          "data-wrap": "nowrap",
          "data-column-gap": "3.5",
        },
        style: {},
      },
    },
    {
      attributes: { "column-gap": "4" },
      written: {
        classes: ["wui-stack"],
        attributes: {
          "data-wui-component": "stack",
          "data-part": "root",
          "data-direction": "column",
          "data-wrap": "nowrap",
          "data-column-gap": "4",
        },
        style: {},
      },
    },
    {
      attributes: { "column-gap": "5" },
      written: {
        classes: ["wui-stack"],
        attributes: {
          "data-wui-component": "stack",
          "data-part": "root",
          "data-direction": "column",
          "data-wrap": "nowrap",
          "data-column-gap": "5",
        },
        style: {},
      },
    },
    {
      attributes: { "column-gap": "6" },
      written: {
        classes: ["wui-stack"],
        attributes: {
          "data-wui-component": "stack",
          "data-part": "root",
          "data-direction": "column",
          "data-wrap": "nowrap",
          "data-column-gap": "6",
        },
        style: {},
      },
    },
    {
      attributes: { "column-gap": "8" },
      written: {
        classes: ["wui-stack"],
        attributes: {
          "data-wui-component": "stack",
          "data-part": "root",
          "data-direction": "column",
          "data-wrap": "nowrap",
          "data-column-gap": "8",
        },
        style: {},
      },
    },
    {
      attributes: { "column-gap": "10" },
      written: {
        classes: ["wui-stack"],
        attributes: {
          "data-wui-component": "stack",
          "data-part": "root",
          "data-direction": "column",
          "data-wrap": "nowrap",
          "data-column-gap": "10",
        },
        style: {},
      },
    },
    {
      attributes: { "column-gap": "12" },
      written: {
        classes: ["wui-stack"],
        attributes: {
          "data-wui-component": "stack",
          "data-part": "root",
          "data-direction": "column",
          "data-wrap": "nowrap",
          "data-column-gap": "12",
        },
        style: {},
      },
    },
    {
      attributes: { "column-gap": "16" },
      written: {
        classes: ["wui-stack"],
        attributes: {
          "data-wui-component": "stack",
          "data-part": "root",
          "data-direction": "column",
          "data-wrap": "nowrap",
          "data-column-gap": "16",
        },
        style: {},
      },
    },
    {
      attributes: { "column-gap": "20" },
      written: {
        classes: ["wui-stack"],
        attributes: {
          "data-wui-component": "stack",
          "data-part": "root",
          "data-direction": "column",
          "data-wrap": "nowrap",
          "data-column-gap": "20",
        },
        style: {},
      },
    },
    {
      attributes: { "column-gap": "24" },
      written: {
        classes: ["wui-stack"],
        attributes: {
          "data-wui-component": "stack",
          "data-part": "root",
          "data-direction": "column",
          "data-wrap": "nowrap",
          "data-column-gap": "24",
        },
        style: {},
      },
    },
    {
      attributes: { "padding-inline": "4" },
      written: {
        classes: ["wui-stack"],
        attributes: {
          "data-wui-component": "stack",
          "data-part": "root",
          "data-direction": "column",
          "data-wrap": "nowrap",
        },
        style: { "padding-inline": "var(--wui-spacing-4)" },
      },
    },
    {
      attributes: { "padding-inline": "4 2.5" },
      written: {
        classes: ["wui-stack"],
        attributes: {
          "data-wui-component": "stack",
          "data-part": "root",
          "data-direction": "column",
          "data-wrap": "nowrap",
        },
        style: { "padding-inline": "var(--wui-spacing-4) var(--wui-spacing-2\\.5)" },
      },
    },
    {
      attributes: { "padding-block": "4" },
      written: {
        classes: ["wui-stack"],
        attributes: {
          "data-wui-component": "stack",
          "data-part": "root",
          "data-direction": "column",
          "data-wrap": "nowrap",
        },
        style: { "padding-block": "var(--wui-spacing-4)" },
      },
    },
    {
      attributes: { "padding-block": "4 2.5" },
      written: {
        classes: ["wui-stack"],
        attributes: {
          "data-wui-component": "stack",
          "data-part": "root",
          "data-direction": "column",
          "data-wrap": "nowrap",
        },
        style: { "padding-block": "var(--wui-spacing-4) var(--wui-spacing-2\\.5)" },
      },
    },
    {
      attributes: { "justify-content": "normal" },
      written: {
        classes: ["wui-stack"],
        attributes: {
          "data-wui-component": "stack",
          "data-part": "root",
          "data-direction": "column",
          "data-wrap": "nowrap",
          "data-justify-content": "normal",
        },
        style: {},
      },
    },
    {
      attributes: { "justify-content": "start" },
      written: {
        classes: ["wui-stack"],
        attributes: {
          "data-wui-component": "stack",
          "data-part": "root",
          "data-direction": "column",
          "data-wrap": "nowrap",
          "data-justify-content": "start",
        },
        style: {},
      },
    },
    {
      attributes: { "justify-content": "end" },
      written: {
        classes: ["wui-stack"],
        attributes: {
          "data-wui-component": "stack",
          "data-part": "root",
          "data-direction": "column",
          "data-wrap": "nowrap",
          "data-justify-content": "end",
        },
        style: {},
      },
    },
    {
      attributes: { "justify-content": "center" },
      written: {
        classes: ["wui-stack"],
        attributes: {
          "data-wui-component": "stack",
          "data-part": "root",
          "data-direction": "column",
          "data-wrap": "nowrap",
          "data-justify-content": "center",
        },
        style: {},
      },
    },
    {
      attributes: { "justify-content": "flex-start" },
      written: {
        classes: ["wui-stack"],
        attributes: {
          "data-wui-component": "stack",
          "data-part": "root",
          "data-direction": "column",
          "data-wrap": "nowrap",
          "data-justify-content": "flex-start",
        },
        style: {},
      },
    },
    {
      attributes: { "justify-content": "flex-end" },
      written: {
        classes: ["wui-stack"],
        attributes: {
          "data-wui-component": "stack",
          "data-part": "root",
          "data-direction": "column",
          "data-wrap": "nowrap",
          "data-justify-content": "flex-end",
        },
        style: {},
      },
    },
    {
      attributes: { "justify-content": "space-between" },
      written: {
        classes: ["wui-stack"],
        attributes: {
          "data-wui-component": "stack",
          "data-part": "root",
          "data-direction": "column",
          "data-wrap": "nowrap",
          "data-justify-content": "space-between",
        },
        style: {},
      },
    },
    {
      attributes: { "justify-content": "space-around" },
      written: {
        classes: ["wui-stack"],
        attributes: {
          "data-wui-component": "stack",
          "data-part": "root",
          "data-direction": "column",
          "data-wrap": "nowrap",
          "data-justify-content": "space-around",
        },
        style: {},
      },
    },
    {
      attributes: { "justify-content": "space-evenly" },
      written: {
        classes: ["wui-stack"],
        attributes: {
          "data-wui-component": "stack",
          "data-part": "root",
          "data-direction": "column",
          "data-wrap": "nowrap",
          "data-justify-content": "space-evenly",
        },
        style: {},
      },
    },
    {
      attributes: { "align-items": "normal" },
      written: {
        classes: ["wui-stack"],
        attributes: {
          "data-wui-component": "stack",
          "data-part": "root",
          "data-direction": "column",
          "data-wrap": "nowrap",
          "data-align-items": "normal",
        },
        style: {},
      },
    },
    {
      attributes: { "align-items": "stretch" },
      written: {
        classes: ["wui-stack"],
        attributes: {
          "data-wui-component": "stack",
          "data-part": "root",
          "data-direction": "column",
          "data-wrap": "nowrap",
          "data-align-items": "stretch",
        },
        style: {},
      },
    },
    {
      attributes: { "align-items": "start" },
      written: {
        classes: ["wui-stack"],
        attributes: {
          "data-wui-component": "stack",
          "data-part": "root",
          "data-direction": "column",
          "data-wrap": "nowrap",
          "data-align-items": "start",
        },
        style: {},
      },
    },
    {
      attributes: { "align-items": "end" },
      written: {
        classes: ["wui-stack"],
        attributes: {
          "data-wui-component": "stack",
          "data-part": "root",
          "data-direction": "column",
          "data-wrap": "nowrap",
          "data-align-items": "end",
        },
        style: {},
      },
    },
    {
      attributes: { "align-items": "center" },
      written: {
        classes: ["wui-stack"],
        attributes: {
          "data-wui-component": "stack",
          "data-part": "root",
          "data-direction": "column",
          "data-wrap": "nowrap",
          "data-align-items": "center",
        },
        style: {},
      },
    },
    {
      attributes: { "align-items": "self-start" },
      written: {
        classes: ["wui-stack"],
        attributes: {
          "data-wui-component": "stack",
          "data-part": "root",
          "data-direction": "column",
          "data-wrap": "nowrap",
          "data-align-items": "self-start",
        },
        style: {},
      },
    },
    {
      attributes: { "align-items": "self-end" },
      written: {
        classes: ["wui-stack"],
        attributes: {
          "data-wui-component": "stack",
          "data-part": "root",
          "data-direction": "column",
          "data-wrap": "nowrap",
          "data-align-items": "self-end",
        },
        style: {},
      },
    },
    {
      attributes: { "align-items": "flex-start" },
      written: {
        classes: ["wui-stack"],
        attributes: {
          "data-wui-component": "stack",
          "data-part": "root",
          "data-direction": "column",
          "data-wrap": "nowrap",
          "data-align-items": "flex-start",
        },
        style: {},
      },
    },
    {
      attributes: { "align-items": "flex-end" },
      written: {
        classes: ["wui-stack"],
        attributes: {
          "data-wui-component": "stack",
          "data-part": "root",
          "data-direction": "column",
          "data-wrap": "nowrap",
          "data-align-items": "flex-end",
        },
        style: {},
      },
    },
    {
      attributes: { "align-items": "baseline" },
      written: {
        classes: ["wui-stack"],
        attributes: {
          "data-wui-component": "stack",
          "data-part": "root",
          "data-direction": "column",
          "data-wrap": "nowrap",
          "data-align-items": "baseline",
        },
        style: {},
      },
    },
    {
      attributes: { "align-items": "first baseline" },
      written: {
        classes: ["wui-stack"],
        attributes: {
          "data-wui-component": "stack",
          "data-part": "root",
          "data-direction": "column",
          "data-wrap": "nowrap",
          "data-align-items": "first baseline",
        },
        style: {},
      },
    },
    {
      attributes: { "align-items": "last baseline" },
      written: {
        classes: ["wui-stack"],
        attributes: {
          "data-wui-component": "stack",
          "data-part": "root",
          "data-direction": "column",
          "data-wrap": "nowrap",
          "data-align-items": "last baseline",
        },
        style: {},
      },
    },
    {
      attributes: { "align-content": "normal" },
      written: {
        classes: ["wui-stack"],
        attributes: {
          "data-wui-component": "stack",
          "data-part": "root",
          "data-direction": "column",
          "data-wrap": "nowrap",
          "data-align-content": "normal",
        },
        style: {},
      },
    },
    {
      attributes: { "align-content": "start" },
      written: {
        classes: ["wui-stack"],
        attributes: {
          "data-wui-component": "stack",
          "data-part": "root",
          "data-direction": "column",
          "data-wrap": "nowrap",
          "data-align-content": "start",
        },
        style: {},
      },
    },
    {
      attributes: { "align-content": "end" },
      written: {
        classes: ["wui-stack"],
        attributes: {
          "data-wui-component": "stack",
          "data-part": "root",
          "data-direction": "column",
          "data-wrap": "nowrap",
          "data-align-content": "end",
        },
        style: {},
      },
    },
    {
      attributes: { "align-content": "center" },
      written: {
        classes: ["wui-stack"],
        attributes: {
          "data-wui-component": "stack",
          "data-part": "root",
          "data-direction": "column",
          "data-wrap": "nowrap",
          "data-align-content": "center",
        },
        style: {},
      },
    },
    {
      attributes: { "align-content": "flex-start" },
      written: {
        classes: ["wui-stack"],
        attributes: {
          "data-wui-component": "stack",
          "data-part": "root",
          "data-direction": "column",
          "data-wrap": "nowrap",
          "data-align-content": "flex-start",
        },
        style: {},
      },
    },
    {
      attributes: { "align-content": "flex-end" },
      written: {
        classes: ["wui-stack"],
        attributes: {
          "data-wui-component": "stack",
          "data-part": "root",
          "data-direction": "column",
          "data-wrap": "nowrap",
          "data-align-content": "flex-end",
        },
        style: {},
      },
    },
    {
      attributes: { "align-content": "stretch" },
      written: {
        classes: ["wui-stack"],
        attributes: {
          "data-wui-component": "stack",
          "data-part": "root",
          "data-direction": "column",
          "data-wrap": "nowrap",
          "data-align-content": "stretch",
        },
        style: {},
      },
    },
    {
      attributes: { "align-content": "space-between" },
      written: {
        classes: ["wui-stack"],
        attributes: {
          "data-wui-component": "stack",
          "data-part": "root",
          "data-direction": "column",
          "data-wrap": "nowrap",
          "data-align-content": "space-between",
        },
        style: {},
      },
    },
    {
      attributes: { "align-content": "space-around" },
      written: {
        classes: ["wui-stack"],
        attributes: {
          "data-wui-component": "stack",
          "data-part": "root",
          "data-direction": "column",
          "data-wrap": "nowrap",
          "data-align-content": "space-around",
        },
        style: {},
      },
    },
    {
      attributes: { "align-content": "space-evenly" },
      written: {
        classes: ["wui-stack"],
        attributes: {
          "data-wui-component": "stack",
          "data-part": "root",
          "data-direction": "column",
          "data-wrap": "nowrap",
          "data-align-content": "space-evenly",
        },
        style: {},
      },
    },
    {
      attributes: {
        at: '{"sm":{"gap":4,"columns":2,"columnSpan":2,"grow":1},"xl":{"rowGap":6,"alignItems":"center"}}',
      },
      written: {
        classes: ["wui-stack"],
        attributes: {
          "data-wui-component": "stack",
          "data-part": "root",
          "data-at": "sm xl",
          "data-direction": "column",
          "data-wrap": "nowrap",
        },
        style: {
          "row-gap":
            "var(--wui-below-sm, normal) var(--wui-from-sm, var(--wui-below-xl, var(--wui-spacing-4))) var(--wui-from-xl, var(--wui-spacing-6))",
          "column-gap": "var(--wui-below-sm, normal) var(--wui-from-sm, var(--wui-spacing-4))",
          "align-items": "var(--wui-below-xl, normal) var(--wui-from-xl, center)",
        },
      },
    },
    {
      attributes: { inline: "" },
      written: {
        classes: ["wui-stack"],
        attributes: {
          "data-wui-component": "stack",
          "data-part": "root",
          "data-direction": "column",
          "data-wrap": "nowrap",
          "data-inline": "",
        },
        style: {},
      },
    },
    {
      attributes: { inline: "false" },
      written: {
        classes: ["wui-stack"],
        attributes: {
          "data-wui-component": "stack",
          "data-part": "root",
          "data-direction": "column",
          "data-wrap": "nowrap",
        },
        style: {},
      },
    },
    {
      attributes: { tone: "dark" },
      written: {
        classes: ["wui-stack", "dark"],
        attributes: {
          "data-wui-component": "stack",
          "data-part": "root",
          "data-direction": "column",
          "data-wrap": "nowrap",
        },
        style: {},
      },
    },
  ],
  parts: {},
});
