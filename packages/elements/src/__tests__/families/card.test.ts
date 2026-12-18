// Generated from packages/core/src/blueprint/components/card.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated cdfbf6f0bbf6d521
import { defineCard } from "../../card";
import { familyTests } from "../run";
import { visualTests } from "../visual";

familyTests("Card");
visualTests("Card", defineCard, {
  props: { variant: ["variant", "elevated"] },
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
