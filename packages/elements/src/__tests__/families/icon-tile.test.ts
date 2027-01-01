// Generated from packages/core/src/blueprint/components/icon-tile.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated db44a02c3015fa15
import { defineIconTile } from "../../icon-tile";
import { familyTests } from "../run";
import { visualTests } from "../visual";

familyTests("IconTile");
visualTests("IconTile", defineIconTile, {
  props: {
    color: ["color", null],
    size: ["size", "md"],
    shape: ["shape", "box"],
    variant: ["variant", "solid"],
  },
  cases: [
    {
      attributes: {},
      written: {
        classes: ["wui-icon-tile"],
        attributes: {
          "aria-hidden": "true",
          "data-wui-component": "icon-tile",
          "data-part": "root",
        },
        style: {},
      },
    },
    {
      attributes: { color: "24rem" },
      written: {
        classes: ["wui-icon-tile"],
        attributes: {
          "aria-hidden": "true",
          "data-wui-component": "icon-tile",
          "data-part": "root",
        },
        style: { "--wui-icon-tile-color": "24rem" },
      },
    },
    {
      attributes: { size: "sm" },
      written: {
        classes: ["wui-icon-tile", "wui-icon-tile--sm"],
        attributes: {
          "aria-hidden": "true",
          "data-wui-component": "icon-tile",
          "data-part": "root",
        },
        style: {},
      },
    },
    {
      attributes: { size: "md" },
      written: {
        classes: ["wui-icon-tile"],
        attributes: {
          "aria-hidden": "true",
          "data-wui-component": "icon-tile",
          "data-part": "root",
        },
        style: {},
      },
    },
    {
      attributes: { size: "lg" },
      written: {
        classes: ["wui-icon-tile", "wui-icon-tile--lg"],
        attributes: {
          "aria-hidden": "true",
          "data-wui-component": "icon-tile",
          "data-part": "root",
        },
        style: {},
      },
    },
    {
      attributes: { shape: "box" },
      written: {
        classes: ["wui-icon-tile"],
        attributes: {
          "aria-hidden": "true",
          "data-wui-component": "icon-tile",
          "data-part": "root",
        },
        style: {},
      },
    },
    {
      attributes: { shape: "round" },
      written: {
        classes: ["wui-icon-tile", "wui-icon-tile--round"],
        attributes: {
          "aria-hidden": "true",
          "data-wui-component": "icon-tile",
          "data-part": "root",
        },
        style: {},
      },
    },
    {
      attributes: { variant: "solid" },
      written: {
        classes: ["wui-icon-tile"],
        attributes: {
          "aria-hidden": "true",
          "data-wui-component": "icon-tile",
          "data-part": "root",
        },
        style: {},
      },
    },
    {
      attributes: { variant: "soft" },
      written: {
        classes: ["wui-icon-tile", "wui-icon-tile--soft"],
        attributes: {
          "aria-hidden": "true",
          "data-wui-component": "icon-tile",
          "data-part": "root",
        },
        style: {},
      },
    },
  ],
  parts: {},
});
