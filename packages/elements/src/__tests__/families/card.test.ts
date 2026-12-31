// Generated from packages/core/src/blueprint/components/card.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated 380581181a5469f1
import { defineCard } from "../../card";
import { familyTests } from "../run";
import { visualTests } from "../visual";

familyTests("Card");
visualTests("Card", defineCard, {
  props: {
    tint: ["tint", null],
    scheme: ["scheme", null],
    padding: ["padding", null],
    flush: ["flush", null],
    variant: ["variant", "elevated"],
  },
  cases: [
    {
      attributes: {},
      written: {
        classes: ["wui-card"],
        attributes: {
          "data-wui-component": "card",
          "data-part": "root",
          "data-variant": "elevated",
        },
        style: {},
      },
    },
    {
      attributes: { tint: "24rem" },
      written: {
        classes: ["wui-card", "wui-card--tinted"],
        attributes: {
          "data-wui-component": "card",
          "data-part": "root",
          "data-variant": "elevated",
        },
        style: { "--wui-card-tint": "24rem" },
      },
    },
    {
      attributes: { scheme: "dark" },
      written: {
        classes: ["wui-card", "wui-card--dark", "dark"],
        attributes: {
          "data-wui-component": "card",
          "data-part": "root",
          "data-variant": "elevated",
        },
        style: {},
      },
    },
    {
      attributes: { padding: "none" },
      written: {
        classes: ["wui-card", "wui-p-none"],
        attributes: {
          "data-wui-component": "card",
          "data-part": "root",
          "data-variant": "elevated",
        },
        style: {},
      },
    },
    {
      attributes: { padding: "1" },
      written: {
        classes: ["wui-card", "wui-p-1"],
        attributes: {
          "data-wui-component": "card",
          "data-part": "root",
          "data-variant": "elevated",
        },
        style: {},
      },
    },
    {
      attributes: { padding: "2" },
      written: {
        classes: ["wui-card", "wui-p-2"],
        attributes: {
          "data-wui-component": "card",
          "data-part": "root",
          "data-variant": "elevated",
        },
        style: {},
      },
    },
    {
      attributes: { padding: "3" },
      written: {
        classes: ["wui-card", "wui-p-3"],
        attributes: {
          "data-wui-component": "card",
          "data-part": "root",
          "data-variant": "elevated",
        },
        style: {},
      },
    },
    {
      attributes: { padding: "4" },
      written: {
        classes: ["wui-card", "wui-p-4"],
        attributes: {
          "data-wui-component": "card",
          "data-part": "root",
          "data-variant": "elevated",
        },
        style: {},
      },
    },
    {
      attributes: { padding: "5" },
      written: {
        classes: ["wui-card", "wui-p-5"],
        attributes: {
          "data-wui-component": "card",
          "data-part": "root",
          "data-variant": "elevated",
        },
        style: {},
      },
    },
    {
      attributes: { padding: "6" },
      written: {
        classes: ["wui-card", "wui-p-6"],
        attributes: {
          "data-wui-component": "card",
          "data-part": "root",
          "data-variant": "elevated",
        },
        style: {},
      },
    },
    {
      attributes: { padding: "8" },
      written: {
        classes: ["wui-card", "wui-p-8"],
        attributes: {
          "data-wui-component": "card",
          "data-part": "root",
          "data-variant": "elevated",
        },
        style: {},
      },
    },
    {
      attributes: { flush: "" },
      written: {
        classes: ["wui-card", "wui-card--flush"],
        attributes: {
          "data-wui-component": "card",
          "data-part": "root",
          "data-variant": "elevated",
        },
        style: {},
      },
    },
    {
      attributes: { flush: "false" },
      written: {
        classes: ["wui-card"],
        attributes: {
          "data-wui-component": "card",
          "data-part": "root",
          "data-variant": "elevated",
        },
        style: {},
      },
    },
    {
      attributes: { variant: "elevated" },
      written: {
        classes: ["wui-card"],
        attributes: {
          "data-wui-component": "card",
          "data-part": "root",
          "data-variant": "elevated",
        },
        style: {},
      },
    },
    {
      attributes: { variant: "outlined" },
      written: {
        classes: ["wui-card", "wui-card--outlined"],
        attributes: {
          "data-wui-component": "card",
          "data-part": "root",
          "data-variant": "outlined",
        },
        style: {},
      },
    },
    {
      attributes: { variant: "filled" },
      written: {
        classes: ["wui-card", "wui-card--filled"],
        attributes: { "data-wui-component": "card", "data-part": "root", "data-variant": "filled" },
        style: {},
      },
    },
    {
      attributes: { variant: "flat" },
      written: {
        classes: ["wui-card", "wui-card--flat"],
        attributes: { "data-wui-component": "card", "data-part": "root", "data-variant": "flat" },
        style: {},
      },
    },
  ],
  parts: {
    header: {
      tag: "div",
      cases: [
        { attributes: {}, written: { classes: ["wui-card__header"], attributes: {}, style: {} } },
      ],
    },
    content: {
      tag: "div",
      cases: [
        { attributes: {}, written: { classes: ["wui-card__content"], attributes: {}, style: {} } },
      ],
    },
    footer: {
      tag: "div",
      cases: [
        { attributes: {}, written: { classes: ["wui-card__footer"], attributes: {}, style: {} } },
      ],
    },
  },
});
