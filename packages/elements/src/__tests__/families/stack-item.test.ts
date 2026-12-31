// Generated from packages/core/src/blueprint/components/stack-item.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated aeb2afcc0f43a955
import { defineStackItem } from "../../stack-item";
import { familyTests } from "../run";
import { visualTests } from "../visual";

familyTests("StackItem");
visualTests("StackItem", defineStackItem, {
  props: {
    grow: ["grow", null],
    shrink: ["shrink", null],
    basis: ["basis", null],
    alignSelf: ["align-self", null],
    at: ["at", null],
  },
  cases: [
    {
      attributes: {},
      written: {
        classes: ["wui-stack__item"],
        attributes: { "data-wui-component": "stack-item", "data-part": "root" },
        style: {},
      },
    },
    {
      attributes: { grow: "3" },
      written: {
        classes: ["wui-stack__item"],
        attributes: { "data-wui-component": "stack-item", "data-part": "root" },
        style: { "flex-grow": "3" },
      },
    },
    {
      attributes: { shrink: "3" },
      written: {
        classes: ["wui-stack__item"],
        attributes: { "data-wui-component": "stack-item", "data-part": "root" },
        style: { "flex-shrink": "3" },
      },
    },
    {
      attributes: { basis: "auto" },
      written: {
        classes: ["wui-stack__item"],
        attributes: {
          "data-wui-component": "stack-item",
          "data-part": "root",
          "data-basis": "auto",
        },
        style: {},
      },
    },
    {
      attributes: { basis: "content" },
      written: {
        classes: ["wui-stack__item"],
        attributes: {
          "data-wui-component": "stack-item",
          "data-part": "root",
          "data-basis": "content",
        },
        style: {},
      },
    },
    {
      attributes: { basis: "max-content" },
      written: {
        classes: ["wui-stack__item"],
        attributes: {
          "data-wui-component": "stack-item",
          "data-part": "root",
          "data-basis": "max-content",
        },
        style: {},
      },
    },
    {
      attributes: { basis: "min-content" },
      written: {
        classes: ["wui-stack__item"],
        attributes: {
          "data-wui-component": "stack-item",
          "data-part": "root",
          "data-basis": "min-content",
        },
        style: {},
      },
    },
    {
      attributes: { basis: "fit-content" },
      written: {
        classes: ["wui-stack__item"],
        attributes: {
          "data-wui-component": "stack-item",
          "data-part": "root",
          "data-basis": "fit-content",
        },
        style: {},
      },
    },
    {
      attributes: { basis: "0" },
      written: {
        classes: ["wui-stack__item"],
        attributes: { "data-wui-component": "stack-item", "data-part": "root", "data-basis": "0" },
        style: {},
      },
    },
    {
      attributes: { basis: "0.5" },
      written: {
        classes: ["wui-stack__item"],
        attributes: {
          "data-wui-component": "stack-item",
          "data-part": "root",
          "data-basis": "0.5",
        },
        style: {},
      },
    },
    {
      attributes: { basis: "1" },
      written: {
        classes: ["wui-stack__item"],
        attributes: { "data-wui-component": "stack-item", "data-part": "root", "data-basis": "1" },
        style: {},
      },
    },
    {
      attributes: { basis: "1.5" },
      written: {
        classes: ["wui-stack__item"],
        attributes: {
          "data-wui-component": "stack-item",
          "data-part": "root",
          "data-basis": "1.5",
        },
        style: {},
      },
    },
    {
      attributes: { basis: "2" },
      written: {
        classes: ["wui-stack__item"],
        attributes: { "data-wui-component": "stack-item", "data-part": "root", "data-basis": "2" },
        style: {},
      },
    },
    {
      attributes: { basis: "2.5" },
      written: {
        classes: ["wui-stack__item"],
        attributes: {
          "data-wui-component": "stack-item",
          "data-part": "root",
          "data-basis": "2.5",
        },
        style: {},
      },
    },
    {
      attributes: { basis: "3" },
      written: {
        classes: ["wui-stack__item"],
        attributes: { "data-wui-component": "stack-item", "data-part": "root", "data-basis": "3" },
        style: {},
      },
    },
    {
      attributes: { basis: "3.5" },
      written: {
        classes: ["wui-stack__item"],
        attributes: {
          "data-wui-component": "stack-item",
          "data-part": "root",
          "data-basis": "3.5",
        },
        style: {},
      },
    },
    {
      attributes: { basis: "4" },
      written: {
        classes: ["wui-stack__item"],
        attributes: { "data-wui-component": "stack-item", "data-part": "root", "data-basis": "4" },
        style: {},
      },
    },
    {
      attributes: { basis: "5" },
      written: {
        classes: ["wui-stack__item"],
        attributes: { "data-wui-component": "stack-item", "data-part": "root", "data-basis": "5" },
        style: {},
      },
    },
    {
      attributes: { basis: "6" },
      written: {
        classes: ["wui-stack__item"],
        attributes: { "data-wui-component": "stack-item", "data-part": "root", "data-basis": "6" },
        style: {},
      },
    },
    {
      attributes: { basis: "8" },
      written: {
        classes: ["wui-stack__item"],
        attributes: { "data-wui-component": "stack-item", "data-part": "root", "data-basis": "8" },
        style: {},
      },
    },
    {
      attributes: { basis: "10" },
      written: {
        classes: ["wui-stack__item"],
        attributes: { "data-wui-component": "stack-item", "data-part": "root", "data-basis": "10" },
        style: {},
      },
    },
    {
      attributes: { basis: "12" },
      written: {
        classes: ["wui-stack__item"],
        attributes: { "data-wui-component": "stack-item", "data-part": "root", "data-basis": "12" },
        style: {},
      },
    },
    {
      attributes: { basis: "16" },
      written: {
        classes: ["wui-stack__item"],
        attributes: { "data-wui-component": "stack-item", "data-part": "root", "data-basis": "16" },
        style: {},
      },
    },
    {
      attributes: { basis: "20" },
      written: {
        classes: ["wui-stack__item"],
        attributes: { "data-wui-component": "stack-item", "data-part": "root", "data-basis": "20" },
        style: {},
      },
    },
    {
      attributes: { basis: "24" },
      written: {
        classes: ["wui-stack__item"],
        attributes: { "data-wui-component": "stack-item", "data-part": "root", "data-basis": "24" },
        style: {},
      },
    },
    {
      attributes: { "align-self": "auto" },
      written: {
        classes: ["wui-stack__item"],
        attributes: {
          "data-wui-component": "stack-item",
          "data-part": "root",
          "data-align-self": "auto",
        },
        style: {},
      },
    },
    {
      attributes: { "align-self": "normal" },
      written: {
        classes: ["wui-stack__item"],
        attributes: {
          "data-wui-component": "stack-item",
          "data-part": "root",
          "data-align-self": "normal",
        },
        style: {},
      },
    },
    {
      attributes: { "align-self": "stretch" },
      written: {
        classes: ["wui-stack__item"],
        attributes: {
          "data-wui-component": "stack-item",
          "data-part": "root",
          "data-align-self": "stretch",
        },
        style: {},
      },
    },
    {
      attributes: { "align-self": "start" },
      written: {
        classes: ["wui-stack__item"],
        attributes: {
          "data-wui-component": "stack-item",
          "data-part": "root",
          "data-align-self": "start",
        },
        style: {},
      },
    },
    {
      attributes: { "align-self": "end" },
      written: {
        classes: ["wui-stack__item"],
        attributes: {
          "data-wui-component": "stack-item",
          "data-part": "root",
          "data-align-self": "end",
        },
        style: {},
      },
    },
    {
      attributes: { "align-self": "center" },
      written: {
        classes: ["wui-stack__item"],
        attributes: {
          "data-wui-component": "stack-item",
          "data-part": "root",
          "data-align-self": "center",
        },
        style: {},
      },
    },
    {
      attributes: { "align-self": "self-start" },
      written: {
        classes: ["wui-stack__item"],
        attributes: {
          "data-wui-component": "stack-item",
          "data-part": "root",
          "data-align-self": "self-start",
        },
        style: {},
      },
    },
    {
      attributes: { "align-self": "self-end" },
      written: {
        classes: ["wui-stack__item"],
        attributes: {
          "data-wui-component": "stack-item",
          "data-part": "root",
          "data-align-self": "self-end",
        },
        style: {},
      },
    },
    {
      attributes: { "align-self": "flex-start" },
      written: {
        classes: ["wui-stack__item"],
        attributes: {
          "data-wui-component": "stack-item",
          "data-part": "root",
          "data-align-self": "flex-start",
        },
        style: {},
      },
    },
    {
      attributes: { "align-self": "flex-end" },
      written: {
        classes: ["wui-stack__item"],
        attributes: {
          "data-wui-component": "stack-item",
          "data-part": "root",
          "data-align-self": "flex-end",
        },
        style: {},
      },
    },
    {
      attributes: { "align-self": "baseline" },
      written: {
        classes: ["wui-stack__item"],
        attributes: {
          "data-wui-component": "stack-item",
          "data-part": "root",
          "data-align-self": "baseline",
        },
        style: {},
      },
    },
    {
      attributes: { "align-self": "first baseline" },
      written: {
        classes: ["wui-stack__item"],
        attributes: {
          "data-wui-component": "stack-item",
          "data-part": "root",
          "data-align-self": "first baseline",
        },
        style: {},
      },
    },
    {
      attributes: { "align-self": "last baseline" },
      written: {
        classes: ["wui-stack__item"],
        attributes: {
          "data-wui-component": "stack-item",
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
        classes: ["wui-stack__item"],
        attributes: { "data-wui-component": "stack-item", "data-part": "root", "data-at": "sm xl" },
        style: { "flex-grow": "var(--wui-below-sm, 0) var(--wui-from-sm, 1)" },
      },
    },
  ],
  parts: {},
});
