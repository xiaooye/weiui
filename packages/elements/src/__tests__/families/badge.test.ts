// Generated from packages/core/src/blueprint/components/badge.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated 6be573dbb2d180e2
import { defineBadge } from "../../badge";
import { familyTests } from "../run";
import { visualTests } from "../visual";

familyTests("Badge");
visualTests("Badge", defineBadge, {
  props: { variant: ["variant", "solid"], color: ["color", "primary"], size: ["size", "md"] },
  cases: [
    {
      attributes: {},
      written: {
        classes: ["wui-badge", "wui-badge--solid"],
        attributes: {
          "data-wui-component": "badge",
          "data-part": "root",
          "data-variant": "solid",
          "data-size": "md",
        },
        style: {},
      },
    },
    {
      attributes: { variant: "solid" },
      written: {
        classes: ["wui-badge", "wui-badge--solid"],
        attributes: {
          "data-wui-component": "badge",
          "data-part": "root",
          "data-variant": "solid",
          "data-size": "md",
        },
        style: {},
      },
    },
    {
      attributes: { variant: "soft" },
      written: {
        classes: ["wui-badge", "wui-badge--soft"],
        attributes: {
          "data-wui-component": "badge",
          "data-part": "root",
          "data-variant": "soft",
          "data-size": "md",
        },
        style: {},
      },
    },
    {
      attributes: { variant: "outline" },
      written: {
        classes: ["wui-badge", "wui-badge--outline"],
        attributes: {
          "data-wui-component": "badge",
          "data-part": "root",
          "data-variant": "outline",
          "data-size": "md",
        },
        style: {},
      },
    },
    {
      attributes: { color: "primary" },
      written: {
        classes: ["wui-badge", "wui-badge--solid"],
        attributes: {
          "data-wui-component": "badge",
          "data-part": "root",
          "data-variant": "solid",
          "data-size": "md",
        },
        style: {},
      },
    },
    {
      attributes: { color: "destructive" },
      written: {
        classes: ["wui-badge", "wui-badge--solid", "wui-badge--destructive"],
        attributes: {
          "data-wui-component": "badge",
          "data-part": "root",
          "data-variant": "solid",
          "data-size": "md",
        },
        style: {},
      },
    },
    {
      attributes: { color: "success" },
      written: {
        classes: ["wui-badge", "wui-badge--solid", "wui-badge--success"],
        attributes: {
          "data-wui-component": "badge",
          "data-part": "root",
          "data-variant": "solid",
          "data-size": "md",
        },
        style: {},
      },
    },
    {
      attributes: { color: "warning" },
      written: {
        classes: ["wui-badge", "wui-badge--solid", "wui-badge--warning"],
        attributes: {
          "data-wui-component": "badge",
          "data-part": "root",
          "data-variant": "solid",
          "data-size": "md",
        },
        style: {},
      },
    },
    {
      attributes: { size: "sm" },
      written: {
        classes: ["wui-badge", "wui-badge--solid", "wui-badge--sm"],
        attributes: {
          "data-wui-component": "badge",
          "data-part": "root",
          "data-variant": "solid",
          "data-size": "sm",
        },
        style: {},
      },
    },
    {
      attributes: { size: "md" },
      written: {
        classes: ["wui-badge", "wui-badge--solid"],
        attributes: {
          "data-wui-component": "badge",
          "data-part": "root",
          "data-variant": "solid",
          "data-size": "md",
        },
        style: {},
      },
    },
    {
      attributes: { size: "lg" },
      written: {
        classes: ["wui-badge", "wui-badge--solid", "wui-badge--lg"],
        attributes: {
          "data-wui-component": "badge",
          "data-part": "root",
          "data-variant": "solid",
          "data-size": "lg",
        },
        style: {},
      },
    },
  ],
  parts: {},
});
