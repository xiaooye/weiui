// Generated from packages/core/src/blueprint/components/button-group.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated bf1d3be128c0aea4
import { defineButtonGroup } from "../../button-group";
import { familyTests } from "../run";
import { visualTests } from "../visual";

familyTests("ButtonGroup");
visualTests("ButtonGroup", defineButtonGroup, {
  props: {
    orientation: ["orientation", "horizontal"],
    variant: ["variant", "attached"],
    size: ["size", null],
  },
  cases: [
    {
      attributes: {},
      written: {
        classes: ["wui-button-group"],
        attributes: {
          role: "group",
          "data-wui-component": "button-group",
          "data-part": "root",
          "data-orientation": "horizontal",
          "data-variant": "attached",
        },
        style: {},
      },
    },
    {
      attributes: { orientation: "horizontal" },
      written: {
        classes: ["wui-button-group"],
        attributes: {
          role: "group",
          "data-wui-component": "button-group",
          "data-part": "root",
          "data-orientation": "horizontal",
          "data-variant": "attached",
        },
        style: {},
      },
    },
    {
      attributes: { orientation: "vertical" },
      written: {
        classes: ["wui-button-group", "wui-button-group--vertical"],
        attributes: {
          role: "group",
          "data-wui-component": "button-group",
          "data-part": "root",
          "data-orientation": "vertical",
          "data-variant": "attached",
        },
        style: {},
      },
    },
    {
      attributes: { variant: "attached" },
      written: {
        classes: ["wui-button-group"],
        attributes: {
          role: "group",
          "data-wui-component": "button-group",
          "data-part": "root",
          "data-orientation": "horizontal",
          "data-variant": "attached",
        },
        style: {},
      },
    },
    {
      attributes: { variant: "spaced" },
      written: {
        classes: ["wui-button-group", "wui-button-group--spaced"],
        attributes: {
          role: "group",
          "data-wui-component": "button-group",
          "data-part": "root",
          "data-orientation": "horizontal",
          "data-variant": "spaced",
        },
        style: {},
      },
    },
    {
      attributes: { size: "xs" },
      written: {
        classes: ["wui-button-group"],
        attributes: {
          role: "group",
          "data-wui-component": "button-group",
          "data-part": "root",
          "data-size": "xs",
          "data-orientation": "horizontal",
          "data-variant": "attached",
        },
        style: {},
      },
    },
    {
      attributes: { size: "sm" },
      written: {
        classes: ["wui-button-group"],
        attributes: {
          role: "group",
          "data-wui-component": "button-group",
          "data-part": "root",
          "data-size": "sm",
          "data-orientation": "horizontal",
          "data-variant": "attached",
        },
        style: {},
      },
    },
    {
      attributes: { size: "md" },
      written: {
        classes: ["wui-button-group"],
        attributes: {
          role: "group",
          "data-wui-component": "button-group",
          "data-part": "root",
          "data-size": "md",
          "data-orientation": "horizontal",
          "data-variant": "attached",
        },
        style: {},
      },
    },
    {
      attributes: { size: "lg" },
      written: {
        classes: ["wui-button-group"],
        attributes: {
          role: "group",
          "data-wui-component": "button-group",
          "data-part": "root",
          "data-size": "lg",
          "data-orientation": "horizontal",
          "data-variant": "attached",
        },
        style: {},
      },
    },
    {
      attributes: { size: "xl" },
      written: {
        classes: ["wui-button-group"],
        attributes: {
          role: "group",
          "data-wui-component": "button-group",
          "data-part": "root",
          "data-size": "xl",
          "data-orientation": "horizontal",
          "data-variant": "attached",
        },
        style: {},
      },
    },
    {
      attributes: { size: "2xl" },
      written: {
        classes: ["wui-button-group"],
        attributes: {
          role: "group",
          "data-wui-component": "button-group",
          "data-part": "root",
          "data-size": "2xl",
          "data-orientation": "horizontal",
          "data-variant": "attached",
        },
        style: {},
      },
    },
    {
      attributes: { size: "icon" },
      written: {
        classes: ["wui-button-group"],
        attributes: {
          role: "group",
          "data-wui-component": "button-group",
          "data-part": "root",
          "data-size": "icon",
          "data-orientation": "horizontal",
          "data-variant": "attached",
        },
        style: {},
      },
    },
  ],
  parts: {},
});
