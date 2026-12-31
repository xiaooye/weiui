// Generated from packages/core/src/blueprint/components/grid-item.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated d8495f9ebe596c88
import { defineGridItem } from "../../grid-item";
import { familyTests } from "../run";
import { visualTests } from "../visual";

familyTests("GridItem");
visualTests("GridItem", defineGridItem, {
  props: {
    column: ["column", null],
    row: ["row", null],
    columnSpan: ["column-span", null],
    rowSpan: ["row-span", null],
    area: ["area", null],
    justifySelf: ["justify-self", null],
    alignSelf: ["align-self", null],
    at: ["at", null],
  },
  cases: [
    {
      attributes: {},
      written: {
        classes: ["wui-grid__item"],
        attributes: { "data-wui-component": "grid-item", "data-part": "root" },
        style: {},
      },
    },
    {
      attributes: { column: "24rem" },
      written: {
        classes: ["wui-grid__item"],
        attributes: { "data-wui-component": "grid-item", "data-part": "root" },
        style: { "grid-column": "24rem" },
      },
    },
    {
      attributes: { row: "24rem" },
      written: {
        classes: ["wui-grid__item"],
        attributes: { "data-wui-component": "grid-item", "data-part": "root" },
        style: { "grid-row": "24rem" },
      },
    },
    {
      attributes: { "column-span": "3" },
      written: {
        classes: ["wui-grid__item"],
        attributes: { "data-wui-component": "grid-item", "data-part": "root" },
        style: { "grid-column": "span 3" },
      },
    },
    {
      attributes: { "row-span": "3" },
      written: {
        classes: ["wui-grid__item"],
        attributes: { "data-wui-component": "grid-item", "data-part": "root" },
        style: { "grid-row": "span 3" },
      },
    },
    {
      attributes: { area: "24rem" },
      written: {
        classes: ["wui-grid__item"],
        attributes: { "data-wui-component": "grid-item", "data-part": "root" },
        style: { "grid-column": "24rem", "grid-row": "24rem" },
      },
    },
    {
      attributes: { "justify-self": "auto" },
      written: {
        classes: ["wui-grid__item"],
        attributes: {
          "data-wui-component": "grid-item",
          "data-part": "root",
          "data-justify-self": "auto",
        },
        style: {},
      },
    },
    {
      attributes: { "justify-self": "normal" },
      written: {
        classes: ["wui-grid__item"],
        attributes: {
          "data-wui-component": "grid-item",
          "data-part": "root",
          "data-justify-self": "normal",
        },
        style: {},
      },
    },
    {
      attributes: { "justify-self": "stretch" },
      written: {
        classes: ["wui-grid__item"],
        attributes: {
          "data-wui-component": "grid-item",
          "data-part": "root",
          "data-justify-self": "stretch",
        },
        style: {},
      },
    },
    {
      attributes: { "justify-self": "start" },
      written: {
        classes: ["wui-grid__item"],
        attributes: {
          "data-wui-component": "grid-item",
          "data-part": "root",
          "data-justify-self": "start",
        },
        style: {},
      },
    },
    {
      attributes: { "justify-self": "end" },
      written: {
        classes: ["wui-grid__item"],
        attributes: {
          "data-wui-component": "grid-item",
          "data-part": "root",
          "data-justify-self": "end",
        },
        style: {},
      },
    },
    {
      attributes: { "justify-self": "center" },
      written: {
        classes: ["wui-grid__item"],
        attributes: {
          "data-wui-component": "grid-item",
          "data-part": "root",
          "data-justify-self": "center",
        },
        style: {},
      },
    },
    {
      attributes: { "justify-self": "self-start" },
      written: {
        classes: ["wui-grid__item"],
        attributes: {
          "data-wui-component": "grid-item",
          "data-part": "root",
          "data-justify-self": "self-start",
        },
        style: {},
      },
    },
    {
      attributes: { "justify-self": "self-end" },
      written: {
        classes: ["wui-grid__item"],
        attributes: {
          "data-wui-component": "grid-item",
          "data-part": "root",
          "data-justify-self": "self-end",
        },
        style: {},
      },
    },
    {
      attributes: { "justify-self": "baseline" },
      written: {
        classes: ["wui-grid__item"],
        attributes: {
          "data-wui-component": "grid-item",
          "data-part": "root",
          "data-justify-self": "baseline",
        },
        style: {},
      },
    },
    {
      attributes: { "justify-self": "first baseline" },
      written: {
        classes: ["wui-grid__item"],
        attributes: {
          "data-wui-component": "grid-item",
          "data-part": "root",
          "data-justify-self": "first baseline",
        },
        style: {},
      },
    },
    {
      attributes: { "justify-self": "last baseline" },
      written: {
        classes: ["wui-grid__item"],
        attributes: {
          "data-wui-component": "grid-item",
          "data-part": "root",
          "data-justify-self": "last baseline",
        },
        style: {},
      },
    },
    {
      attributes: { "align-self": "auto" },
      written: {
        classes: ["wui-grid__item"],
        attributes: {
          "data-wui-component": "grid-item",
          "data-part": "root",
          "data-align-self": "auto",
        },
        style: {},
      },
    },
    {
      attributes: { "align-self": "normal" },
      written: {
        classes: ["wui-grid__item"],
        attributes: {
          "data-wui-component": "grid-item",
          "data-part": "root",
          "data-align-self": "normal",
        },
        style: {},
      },
    },
    {
      attributes: { "align-self": "stretch" },
      written: {
        classes: ["wui-grid__item"],
        attributes: {
          "data-wui-component": "grid-item",
          "data-part": "root",
          "data-align-self": "stretch",
        },
        style: {},
      },
    },
    {
      attributes: { "align-self": "start" },
      written: {
        classes: ["wui-grid__item"],
        attributes: {
          "data-wui-component": "grid-item",
          "data-part": "root",
          "data-align-self": "start",
        },
        style: {},
      },
    },
    {
      attributes: { "align-self": "end" },
      written: {
        classes: ["wui-grid__item"],
        attributes: {
          "data-wui-component": "grid-item",
          "data-part": "root",
          "data-align-self": "end",
        },
        style: {},
      },
    },
    {
      attributes: { "align-self": "center" },
      written: {
        classes: ["wui-grid__item"],
        attributes: {
          "data-wui-component": "grid-item",
          "data-part": "root",
          "data-align-self": "center",
        },
        style: {},
      },
    },
    {
      attributes: { "align-self": "self-start" },
      written: {
        classes: ["wui-grid__item"],
        attributes: {
          "data-wui-component": "grid-item",
          "data-part": "root",
          "data-align-self": "self-start",
        },
        style: {},
      },
    },
    {
      attributes: { "align-self": "self-end" },
      written: {
        classes: ["wui-grid__item"],
        attributes: {
          "data-wui-component": "grid-item",
          "data-part": "root",
          "data-align-self": "self-end",
        },
        style: {},
      },
    },
    {
      attributes: { "align-self": "baseline" },
      written: {
        classes: ["wui-grid__item"],
        attributes: {
          "data-wui-component": "grid-item",
          "data-part": "root",
          "data-align-self": "baseline",
        },
        style: {},
      },
    },
    {
      attributes: { "align-self": "first baseline" },
      written: {
        classes: ["wui-grid__item"],
        attributes: {
          "data-wui-component": "grid-item",
          "data-part": "root",
          "data-align-self": "first baseline",
        },
        style: {},
      },
    },
    {
      attributes: { "align-self": "last baseline" },
      written: {
        classes: ["wui-grid__item"],
        attributes: {
          "data-wui-component": "grid-item",
          "data-part": "root",
          "data-align-self": "last baseline",
        },
        style: {},
      },
    },
    {
      attributes: {
        at: '{"sm":{"gap":4,"columns":2,"columnSpan":2,"grow":1},"xl":{"rowGap":6,"alignItems":"center"}}',
      },
      written: {
        classes: ["wui-grid__item"],
        attributes: { "data-wui-component": "grid-item", "data-part": "root", "data-at": "sm xl" },
        style: { "grid-column": "var(--wui-below-sm, auto) var(--wui-from-sm, span 2)" },
      },
    },
  ],
  parts: {},
});
