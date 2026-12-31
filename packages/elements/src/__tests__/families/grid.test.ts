// Generated from packages/core/src/blueprint/components/grid.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated 8f47618ae45a8f9b
import { defineGrid } from "../../grid";
import { familyTests } from "../run";
import { visualTests } from "../visual";

familyTests("Grid");
visualTests("Grid", defineGrid, {
  props: {
    columns: ["columns", null],
    rows: ["rows", null],
    templateColumns: ["template-columns", null],
    templateRows: ["template-rows", null],
    templateAreas: ["template-areas", null],
    autoFlow: ["auto-flow", null],
    autoColumns: ["auto-columns", null],
    autoRows: ["auto-rows", null],
    gap: ["gap", null],
    rowGap: ["row-gap", null],
    columnGap: ["column-gap", null],
    paddingInline: ["padding-inline", null],
    paddingBlock: ["padding-block", null],
    justifyItems: ["justify-items", null],
    alignItems: ["align-items", null],
    justifyContent: ["justify-content", null],
    alignContent: ["align-content", null],
    at: ["at", null],
    inline: ["inline", null],
  },
  cases: [
    {
      attributes: {},
      written: {
        classes: ["wui-grid"],
        attributes: { "data-wui-component": "grid", "data-part": "root" },
        style: {},
      },
    },
    {
      attributes: { columns: "3" },
      written: {
        classes: ["wui-grid", "wui-grid--columns"],
        attributes: { "data-wui-component": "grid", "data-part": "root" },
        style: { "grid-template-columns": "repeat(3, minmax(0, 1fr))" },
      },
    },
    {
      attributes: { rows: "3" },
      written: {
        classes: ["wui-grid", "wui-grid--rows"],
        attributes: { "data-wui-component": "grid", "data-part": "root" },
        style: { "grid-template-rows": "repeat(3, minmax(0, 1fr))" },
      },
    },
    {
      attributes: { "template-columns": "24rem" },
      written: {
        classes: ["wui-grid", "wui-grid--columns"],
        attributes: { "data-wui-component": "grid", "data-part": "root" },
        style: { "grid-template-columns": "24rem" },
      },
    },
    {
      attributes: { "template-rows": "24rem" },
      written: {
        classes: ["wui-grid", "wui-grid--rows"],
        attributes: { "data-wui-component": "grid", "data-part": "root" },
        style: { "grid-template-rows": "24rem" },
      },
    },
    {
      attributes: { "template-areas": "24rem" },
      written: {
        classes: ["wui-grid"],
        attributes: { "data-wui-component": "grid", "data-part": "root" },
        style: { "grid-template-areas": "24rem" },
      },
    },
    {
      attributes: { "auto-flow": "row" },
      written: {
        classes: ["wui-grid"],
        attributes: { "data-wui-component": "grid", "data-part": "root", "data-auto-flow": "row" },
        style: {},
      },
    },
    {
      attributes: { "auto-flow": "column" },
      written: {
        classes: ["wui-grid"],
        attributes: {
          "data-wui-component": "grid",
          "data-part": "root",
          "data-auto-flow": "column",
        },
        style: {},
      },
    },
    {
      attributes: { "auto-flow": "dense" },
      written: {
        classes: ["wui-grid"],
        attributes: {
          "data-wui-component": "grid",
          "data-part": "root",
          "data-auto-flow": "dense",
        },
        style: {},
      },
    },
    {
      attributes: { "auto-flow": "row dense" },
      written: {
        classes: ["wui-grid"],
        attributes: {
          "data-wui-component": "grid",
          "data-part": "root",
          "data-auto-flow": "row dense",
        },
        style: {},
      },
    },
    {
      attributes: { "auto-flow": "column dense" },
      written: {
        classes: ["wui-grid"],
        attributes: {
          "data-wui-component": "grid",
          "data-part": "root",
          "data-auto-flow": "column dense",
        },
        style: {},
      },
    },
    {
      attributes: { "auto-columns": "24rem" },
      written: {
        classes: ["wui-grid"],
        attributes: { "data-wui-component": "grid", "data-part": "root" },
        style: { "grid-auto-columns": "24rem" },
      },
    },
    {
      attributes: { "auto-rows": "24rem" },
      written: {
        classes: ["wui-grid"],
        attributes: { "data-wui-component": "grid", "data-part": "root" },
        style: { "grid-auto-rows": "24rem" },
      },
    },
    {
      attributes: { gap: "0" },
      written: {
        classes: ["wui-grid"],
        attributes: { "data-wui-component": "grid", "data-part": "root", "data-gap": "0" },
        style: {},
      },
    },
    {
      attributes: { gap: "0.5" },
      written: {
        classes: ["wui-grid"],
        attributes: { "data-wui-component": "grid", "data-part": "root", "data-gap": "0.5" },
        style: {},
      },
    },
    {
      attributes: { gap: "1" },
      written: {
        classes: ["wui-grid"],
        attributes: { "data-wui-component": "grid", "data-part": "root", "data-gap": "1" },
        style: {},
      },
    },
    {
      attributes: { gap: "1.5" },
      written: {
        classes: ["wui-grid"],
        attributes: { "data-wui-component": "grid", "data-part": "root", "data-gap": "1.5" },
        style: {},
      },
    },
    {
      attributes: { gap: "2" },
      written: {
        classes: ["wui-grid"],
        attributes: { "data-wui-component": "grid", "data-part": "root", "data-gap": "2" },
        style: {},
      },
    },
    {
      attributes: { gap: "2.5" },
      written: {
        classes: ["wui-grid"],
        attributes: { "data-wui-component": "grid", "data-part": "root", "data-gap": "2.5" },
        style: {},
      },
    },
    {
      attributes: { gap: "3" },
      written: {
        classes: ["wui-grid"],
        attributes: { "data-wui-component": "grid", "data-part": "root", "data-gap": "3" },
        style: {},
      },
    },
    {
      attributes: { gap: "3.5" },
      written: {
        classes: ["wui-grid"],
        attributes: { "data-wui-component": "grid", "data-part": "root", "data-gap": "3.5" },
        style: {},
      },
    },
    {
      attributes: { gap: "4" },
      written: {
        classes: ["wui-grid"],
        attributes: { "data-wui-component": "grid", "data-part": "root", "data-gap": "4" },
        style: {},
      },
    },
    {
      attributes: { gap: "5" },
      written: {
        classes: ["wui-grid"],
        attributes: { "data-wui-component": "grid", "data-part": "root", "data-gap": "5" },
        style: {},
      },
    },
    {
      attributes: { gap: "6" },
      written: {
        classes: ["wui-grid"],
        attributes: { "data-wui-component": "grid", "data-part": "root", "data-gap": "6" },
        style: {},
      },
    },
    {
      attributes: { gap: "8" },
      written: {
        classes: ["wui-grid"],
        attributes: { "data-wui-component": "grid", "data-part": "root", "data-gap": "8" },
        style: {},
      },
    },
    {
      attributes: { gap: "10" },
      written: {
        classes: ["wui-grid"],
        attributes: { "data-wui-component": "grid", "data-part": "root", "data-gap": "10" },
        style: {},
      },
    },
    {
      attributes: { gap: "12" },
      written: {
        classes: ["wui-grid"],
        attributes: { "data-wui-component": "grid", "data-part": "root", "data-gap": "12" },
        style: {},
      },
    },
    {
      attributes: { gap: "16" },
      written: {
        classes: ["wui-grid"],
        attributes: { "data-wui-component": "grid", "data-part": "root", "data-gap": "16" },
        style: {},
      },
    },
    {
      attributes: { gap: "20" },
      written: {
        classes: ["wui-grid"],
        attributes: { "data-wui-component": "grid", "data-part": "root", "data-gap": "20" },
        style: {},
      },
    },
    {
      attributes: { gap: "24" },
      written: {
        classes: ["wui-grid"],
        attributes: { "data-wui-component": "grid", "data-part": "root", "data-gap": "24" },
        style: {},
      },
    },
    {
      attributes: { "row-gap": "0" },
      written: {
        classes: ["wui-grid"],
        attributes: { "data-wui-component": "grid", "data-part": "root", "data-row-gap": "0" },
        style: {},
      },
    },
    {
      attributes: { "row-gap": "0.5" },
      written: {
        classes: ["wui-grid"],
        attributes: { "data-wui-component": "grid", "data-part": "root", "data-row-gap": "0.5" },
        style: {},
      },
    },
    {
      attributes: { "row-gap": "1" },
      written: {
        classes: ["wui-grid"],
        attributes: { "data-wui-component": "grid", "data-part": "root", "data-row-gap": "1" },
        style: {},
      },
    },
    {
      attributes: { "row-gap": "1.5" },
      written: {
        classes: ["wui-grid"],
        attributes: { "data-wui-component": "grid", "data-part": "root", "data-row-gap": "1.5" },
        style: {},
      },
    },
    {
      attributes: { "row-gap": "2" },
      written: {
        classes: ["wui-grid"],
        attributes: { "data-wui-component": "grid", "data-part": "root", "data-row-gap": "2" },
        style: {},
      },
    },
    {
      attributes: { "row-gap": "2.5" },
      written: {
        classes: ["wui-grid"],
        attributes: { "data-wui-component": "grid", "data-part": "root", "data-row-gap": "2.5" },
        style: {},
      },
    },
    {
      attributes: { "row-gap": "3" },
      written: {
        classes: ["wui-grid"],
        attributes: { "data-wui-component": "grid", "data-part": "root", "data-row-gap": "3" },
        style: {},
      },
    },
    {
      attributes: { "row-gap": "3.5" },
      written: {
        classes: ["wui-grid"],
        attributes: { "data-wui-component": "grid", "data-part": "root", "data-row-gap": "3.5" },
        style: {},
      },
    },
    {
      attributes: { "row-gap": "4" },
      written: {
        classes: ["wui-grid"],
        attributes: { "data-wui-component": "grid", "data-part": "root", "data-row-gap": "4" },
        style: {},
      },
    },
    {
      attributes: { "row-gap": "5" },
      written: {
        classes: ["wui-grid"],
        attributes: { "data-wui-component": "grid", "data-part": "root", "data-row-gap": "5" },
        style: {},
      },
    },
    {
      attributes: { "row-gap": "6" },
      written: {
        classes: ["wui-grid"],
        attributes: { "data-wui-component": "grid", "data-part": "root", "data-row-gap": "6" },
        style: {},
      },
    },
    {
      attributes: { "row-gap": "8" },
      written: {
        classes: ["wui-grid"],
        attributes: { "data-wui-component": "grid", "data-part": "root", "data-row-gap": "8" },
        style: {},
      },
    },
    {
      attributes: { "row-gap": "10" },
      written: {
        classes: ["wui-grid"],
        attributes: { "data-wui-component": "grid", "data-part": "root", "data-row-gap": "10" },
        style: {},
      },
    },
    {
      attributes: { "row-gap": "12" },
      written: {
        classes: ["wui-grid"],
        attributes: { "data-wui-component": "grid", "data-part": "root", "data-row-gap": "12" },
        style: {},
      },
    },
    {
      attributes: { "row-gap": "16" },
      written: {
        classes: ["wui-grid"],
        attributes: { "data-wui-component": "grid", "data-part": "root", "data-row-gap": "16" },
        style: {},
      },
    },
    {
      attributes: { "row-gap": "20" },
      written: {
        classes: ["wui-grid"],
        attributes: { "data-wui-component": "grid", "data-part": "root", "data-row-gap": "20" },
        style: {},
      },
    },
    {
      attributes: { "row-gap": "24" },
      written: {
        classes: ["wui-grid"],
        attributes: { "data-wui-component": "grid", "data-part": "root", "data-row-gap": "24" },
        style: {},
      },
    },
    {
      attributes: { "column-gap": "0" },
      written: {
        classes: ["wui-grid"],
        attributes: { "data-wui-component": "grid", "data-part": "root", "data-column-gap": "0" },
        style: {},
      },
    },
    {
      attributes: { "column-gap": "0.5" },
      written: {
        classes: ["wui-grid"],
        attributes: { "data-wui-component": "grid", "data-part": "root", "data-column-gap": "0.5" },
        style: {},
      },
    },
    {
      attributes: { "column-gap": "1" },
      written: {
        classes: ["wui-grid"],
        attributes: { "data-wui-component": "grid", "data-part": "root", "data-column-gap": "1" },
        style: {},
      },
    },
    {
      attributes: { "column-gap": "1.5" },
      written: {
        classes: ["wui-grid"],
        attributes: { "data-wui-component": "grid", "data-part": "root", "data-column-gap": "1.5" },
        style: {},
      },
    },
    {
      attributes: { "column-gap": "2" },
      written: {
        classes: ["wui-grid"],
        attributes: { "data-wui-component": "grid", "data-part": "root", "data-column-gap": "2" },
        style: {},
      },
    },
    {
      attributes: { "column-gap": "2.5" },
      written: {
        classes: ["wui-grid"],
        attributes: { "data-wui-component": "grid", "data-part": "root", "data-column-gap": "2.5" },
        style: {},
      },
    },
    {
      attributes: { "column-gap": "3" },
      written: {
        classes: ["wui-grid"],
        attributes: { "data-wui-component": "grid", "data-part": "root", "data-column-gap": "3" },
        style: {},
      },
    },
    {
      attributes: { "column-gap": "3.5" },
      written: {
        classes: ["wui-grid"],
        attributes: { "data-wui-component": "grid", "data-part": "root", "data-column-gap": "3.5" },
        style: {},
      },
    },
    {
      attributes: { "column-gap": "4" },
      written: {
        classes: ["wui-grid"],
        attributes: { "data-wui-component": "grid", "data-part": "root", "data-column-gap": "4" },
        style: {},
      },
    },
    {
      attributes: { "column-gap": "5" },
      written: {
        classes: ["wui-grid"],
        attributes: { "data-wui-component": "grid", "data-part": "root", "data-column-gap": "5" },
        style: {},
      },
    },
    {
      attributes: { "column-gap": "6" },
      written: {
        classes: ["wui-grid"],
        attributes: { "data-wui-component": "grid", "data-part": "root", "data-column-gap": "6" },
        style: {},
      },
    },
    {
      attributes: { "column-gap": "8" },
      written: {
        classes: ["wui-grid"],
        attributes: { "data-wui-component": "grid", "data-part": "root", "data-column-gap": "8" },
        style: {},
      },
    },
    {
      attributes: { "column-gap": "10" },
      written: {
        classes: ["wui-grid"],
        attributes: { "data-wui-component": "grid", "data-part": "root", "data-column-gap": "10" },
        style: {},
      },
    },
    {
      attributes: { "column-gap": "12" },
      written: {
        classes: ["wui-grid"],
        attributes: { "data-wui-component": "grid", "data-part": "root", "data-column-gap": "12" },
        style: {},
      },
    },
    {
      attributes: { "column-gap": "16" },
      written: {
        classes: ["wui-grid"],
        attributes: { "data-wui-component": "grid", "data-part": "root", "data-column-gap": "16" },
        style: {},
      },
    },
    {
      attributes: { "column-gap": "20" },
      written: {
        classes: ["wui-grid"],
        attributes: { "data-wui-component": "grid", "data-part": "root", "data-column-gap": "20" },
        style: {},
      },
    },
    {
      attributes: { "column-gap": "24" },
      written: {
        classes: ["wui-grid"],
        attributes: { "data-wui-component": "grid", "data-part": "root", "data-column-gap": "24" },
        style: {},
      },
    },
    {
      attributes: { "padding-inline": "4" },
      written: {
        classes: ["wui-grid"],
        attributes: { "data-wui-component": "grid", "data-part": "root" },
        style: { "padding-inline": "var(--wui-spacing-4)" },
      },
    },
    {
      attributes: { "padding-inline": "4 2.5" },
      written: {
        classes: ["wui-grid"],
        attributes: { "data-wui-component": "grid", "data-part": "root" },
        style: { "padding-inline": "var(--wui-spacing-4) var(--wui-spacing-2\\.5)" },
      },
    },
    {
      attributes: { "padding-block": "4" },
      written: {
        classes: ["wui-grid"],
        attributes: { "data-wui-component": "grid", "data-part": "root" },
        style: { "padding-block": "var(--wui-spacing-4)" },
      },
    },
    {
      attributes: { "padding-block": "4 2.5" },
      written: {
        classes: ["wui-grid"],
        attributes: { "data-wui-component": "grid", "data-part": "root" },
        style: { "padding-block": "var(--wui-spacing-4) var(--wui-spacing-2\\.5)" },
      },
    },
    {
      attributes: { "justify-items": "normal" },
      written: {
        classes: ["wui-grid"],
        attributes: {
          "data-wui-component": "grid",
          "data-part": "root",
          "data-justify-items": "normal",
        },
        style: {},
      },
    },
    {
      attributes: { "justify-items": "stretch" },
      written: {
        classes: ["wui-grid"],
        attributes: {
          "data-wui-component": "grid",
          "data-part": "root",
          "data-justify-items": "stretch",
        },
        style: {},
      },
    },
    {
      attributes: { "justify-items": "start" },
      written: {
        classes: ["wui-grid"],
        attributes: {
          "data-wui-component": "grid",
          "data-part": "root",
          "data-justify-items": "start",
        },
        style: {},
      },
    },
    {
      attributes: { "justify-items": "end" },
      written: {
        classes: ["wui-grid"],
        attributes: {
          "data-wui-component": "grid",
          "data-part": "root",
          "data-justify-items": "end",
        },
        style: {},
      },
    },
    {
      attributes: { "justify-items": "center" },
      written: {
        classes: ["wui-grid"],
        attributes: {
          "data-wui-component": "grid",
          "data-part": "root",
          "data-justify-items": "center",
        },
        style: {},
      },
    },
    {
      attributes: { "justify-items": "self-start" },
      written: {
        classes: ["wui-grid"],
        attributes: {
          "data-wui-component": "grid",
          "data-part": "root",
          "data-justify-items": "self-start",
        },
        style: {},
      },
    },
    {
      attributes: { "justify-items": "self-end" },
      written: {
        classes: ["wui-grid"],
        attributes: {
          "data-wui-component": "grid",
          "data-part": "root",
          "data-justify-items": "self-end",
        },
        style: {},
      },
    },
    {
      attributes: { "justify-items": "baseline" },
      written: {
        classes: ["wui-grid"],
        attributes: {
          "data-wui-component": "grid",
          "data-part": "root",
          "data-justify-items": "baseline",
        },
        style: {},
      },
    },
    {
      attributes: { "justify-items": "first baseline" },
      written: {
        classes: ["wui-grid"],
        attributes: {
          "data-wui-component": "grid",
          "data-part": "root",
          "data-justify-items": "first baseline",
        },
        style: {},
      },
    },
    {
      attributes: { "justify-items": "last baseline" },
      written: {
        classes: ["wui-grid"],
        attributes: {
          "data-wui-component": "grid",
          "data-part": "root",
          "data-justify-items": "last baseline",
        },
        style: {},
      },
    },
    {
      attributes: { "align-items": "normal" },
      written: {
        classes: ["wui-grid"],
        attributes: {
          "data-wui-component": "grid",
          "data-part": "root",
          "data-align-items": "normal",
        },
        style: {},
      },
    },
    {
      attributes: { "align-items": "stretch" },
      written: {
        classes: ["wui-grid"],
        attributes: {
          "data-wui-component": "grid",
          "data-part": "root",
          "data-align-items": "stretch",
        },
        style: {},
      },
    },
    {
      attributes: { "align-items": "start" },
      written: {
        classes: ["wui-grid"],
        attributes: {
          "data-wui-component": "grid",
          "data-part": "root",
          "data-align-items": "start",
        },
        style: {},
      },
    },
    {
      attributes: { "align-items": "end" },
      written: {
        classes: ["wui-grid"],
        attributes: {
          "data-wui-component": "grid",
          "data-part": "root",
          "data-align-items": "end",
        },
        style: {},
      },
    },
    {
      attributes: { "align-items": "center" },
      written: {
        classes: ["wui-grid"],
        attributes: {
          "data-wui-component": "grid",
          "data-part": "root",
          "data-align-items": "center",
        },
        style: {},
      },
    },
    {
      attributes: { "align-items": "self-start" },
      written: {
        classes: ["wui-grid"],
        attributes: {
          "data-wui-component": "grid",
          "data-part": "root",
          "data-align-items": "self-start",
        },
        style: {},
      },
    },
    {
      attributes: { "align-items": "self-end" },
      written: {
        classes: ["wui-grid"],
        attributes: {
          "data-wui-component": "grid",
          "data-part": "root",
          "data-align-items": "self-end",
        },
        style: {},
      },
    },
    {
      attributes: { "align-items": "baseline" },
      written: {
        classes: ["wui-grid"],
        attributes: {
          "data-wui-component": "grid",
          "data-part": "root",
          "data-align-items": "baseline",
        },
        style: {},
      },
    },
    {
      attributes: { "align-items": "first baseline" },
      written: {
        classes: ["wui-grid"],
        attributes: {
          "data-wui-component": "grid",
          "data-part": "root",
          "data-align-items": "first baseline",
        },
        style: {},
      },
    },
    {
      attributes: { "align-items": "last baseline" },
      written: {
        classes: ["wui-grid"],
        attributes: {
          "data-wui-component": "grid",
          "data-part": "root",
          "data-align-items": "last baseline",
        },
        style: {},
      },
    },
    {
      attributes: { "justify-content": "normal" },
      written: {
        classes: ["wui-grid"],
        attributes: {
          "data-wui-component": "grid",
          "data-part": "root",
          "data-justify-content": "normal",
        },
        style: {},
      },
    },
    {
      attributes: { "justify-content": "start" },
      written: {
        classes: ["wui-grid"],
        attributes: {
          "data-wui-component": "grid",
          "data-part": "root",
          "data-justify-content": "start",
        },
        style: {},
      },
    },
    {
      attributes: { "justify-content": "end" },
      written: {
        classes: ["wui-grid"],
        attributes: {
          "data-wui-component": "grid",
          "data-part": "root",
          "data-justify-content": "end",
        },
        style: {},
      },
    },
    {
      attributes: { "justify-content": "center" },
      written: {
        classes: ["wui-grid"],
        attributes: {
          "data-wui-component": "grid",
          "data-part": "root",
          "data-justify-content": "center",
        },
        style: {},
      },
    },
    {
      attributes: { "justify-content": "stretch" },
      written: {
        classes: ["wui-grid"],
        attributes: {
          "data-wui-component": "grid",
          "data-part": "root",
          "data-justify-content": "stretch",
        },
        style: {},
      },
    },
    {
      attributes: { "justify-content": "space-between" },
      written: {
        classes: ["wui-grid"],
        attributes: {
          "data-wui-component": "grid",
          "data-part": "root",
          "data-justify-content": "space-between",
        },
        style: {},
      },
    },
    {
      attributes: { "justify-content": "space-around" },
      written: {
        classes: ["wui-grid"],
        attributes: {
          "data-wui-component": "grid",
          "data-part": "root",
          "data-justify-content": "space-around",
        },
        style: {},
      },
    },
    {
      attributes: { "justify-content": "space-evenly" },
      written: {
        classes: ["wui-grid"],
        attributes: {
          "data-wui-component": "grid",
          "data-part": "root",
          "data-justify-content": "space-evenly",
        },
        style: {},
      },
    },
    {
      attributes: { "align-content": "normal" },
      written: {
        classes: ["wui-grid"],
        attributes: {
          "data-wui-component": "grid",
          "data-part": "root",
          "data-align-content": "normal",
        },
        style: {},
      },
    },
    {
      attributes: { "align-content": "start" },
      written: {
        classes: ["wui-grid"],
        attributes: {
          "data-wui-component": "grid",
          "data-part": "root",
          "data-align-content": "start",
        },
        style: {},
      },
    },
    {
      attributes: { "align-content": "end" },
      written: {
        classes: ["wui-grid"],
        attributes: {
          "data-wui-component": "grid",
          "data-part": "root",
          "data-align-content": "end",
        },
        style: {},
      },
    },
    {
      attributes: { "align-content": "center" },
      written: {
        classes: ["wui-grid"],
        attributes: {
          "data-wui-component": "grid",
          "data-part": "root",
          "data-align-content": "center",
        },
        style: {},
      },
    },
    {
      attributes: { "align-content": "stretch" },
      written: {
        classes: ["wui-grid"],
        attributes: {
          "data-wui-component": "grid",
          "data-part": "root",
          "data-align-content": "stretch",
        },
        style: {},
      },
    },
    {
      attributes: { "align-content": "space-between" },
      written: {
        classes: ["wui-grid"],
        attributes: {
          "data-wui-component": "grid",
          "data-part": "root",
          "data-align-content": "space-between",
        },
        style: {},
      },
    },
    {
      attributes: { "align-content": "space-around" },
      written: {
        classes: ["wui-grid"],
        attributes: {
          "data-wui-component": "grid",
          "data-part": "root",
          "data-align-content": "space-around",
        },
        style: {},
      },
    },
    {
      attributes: { "align-content": "space-evenly" },
      written: {
        classes: ["wui-grid"],
        attributes: {
          "data-wui-component": "grid",
          "data-part": "root",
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
        classes: ["wui-grid"],
        attributes: { "data-wui-component": "grid", "data-part": "root", "data-at": "sm xl" },
        style: {
          "grid-template-columns":
            "var(--wui-below-sm, none) var(--wui-from-sm, repeat(2, minmax(0, 1fr)))",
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
        classes: ["wui-grid"],
        attributes: { "data-wui-component": "grid", "data-part": "root", "data-inline": "" },
        style: {},
      },
    },
    {
      attributes: { inline: "false" },
      written: {
        classes: ["wui-grid"],
        attributes: { "data-wui-component": "grid", "data-part": "root" },
        style: {},
      },
    },
  ],
  parts: {},
});
