// Generated from packages/core/src/blueprint/components/app-bar.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated f1a2d0c7583df21b
import { defineAppBar } from "../../app-bar";
import { familyTests } from "../run";
import { visualTests } from "../visual";

familyTests("AppBar");
visualTests("AppBar", defineAppBar, {
  props: {
    padding: ["padding", null],
    position: ["position", "sticky"],
    color: ["color", "surface"],
  },
  cases: [
    {
      attributes: {},
      written: {
        classes: ["wui-app-bar"],
        attributes: {
          role: "banner",
          "data-wui-component": "app-bar",
          "data-part": "root",
          "data-position": "sticky",
          "data-color": "surface",
        },
        style: {},
      },
    },
    {
      attributes: { padding: "none" },
      written: {
        classes: ["wui-app-bar", "wui-p-0"],
        attributes: {
          role: "banner",
          "data-wui-component": "app-bar",
          "data-part": "root",
          "data-position": "sticky",
          "data-color": "surface",
        },
        style: {},
      },
    },
    {
      attributes: { position: "static" },
      written: {
        classes: ["wui-app-bar"],
        attributes: {
          role: "banner",
          "data-wui-component": "app-bar",
          "data-part": "root",
          "data-position": "static",
          "data-color": "surface",
        },
        style: {},
      },
    },
    {
      attributes: { position: "sticky" },
      written: {
        classes: ["wui-app-bar"],
        attributes: {
          role: "banner",
          "data-wui-component": "app-bar",
          "data-part": "root",
          "data-position": "sticky",
          "data-color": "surface",
        },
        style: {},
      },
    },
    {
      attributes: { position: "fixed" },
      written: {
        classes: ["wui-app-bar"],
        attributes: {
          role: "banner",
          "data-wui-component": "app-bar",
          "data-part": "root",
          "data-position": "fixed",
          "data-color": "surface",
        },
        style: {},
      },
    },
    {
      attributes: { color: "surface" },
      written: {
        classes: ["wui-app-bar"],
        attributes: {
          role: "banner",
          "data-wui-component": "app-bar",
          "data-part": "root",
          "data-position": "sticky",
          "data-color": "surface",
        },
        style: {},
      },
    },
    {
      attributes: { color: "primary" },
      written: {
        classes: ["wui-app-bar"],
        attributes: {
          role: "banner",
          "data-wui-component": "app-bar",
          "data-part": "root",
          "data-position": "sticky",
          "data-color": "primary",
        },
        style: {},
      },
    },
    {
      attributes: { color: "transparent" },
      written: {
        classes: ["wui-app-bar"],
        attributes: {
          role: "banner",
          "data-wui-component": "app-bar",
          "data-part": "root",
          "data-position": "sticky",
          "data-color": "transparent",
        },
        style: {},
      },
    },
  ],
  parts: {
    brand: {
      tag: "div",
      cases: [
        { attributes: {}, written: { classes: ["wui-app-bar__brand"], attributes: {}, style: {} } },
      ],
    },
    nav: {
      tag: "nav",
      cases: [
        { attributes: {}, written: { classes: ["wui-app-bar__nav"], attributes: {}, style: {} } },
      ],
    },
    link: {
      tag: "button",
      cases: [
        {
          attributes: {},
          written: { classes: ["wui-app-bar__link"], attributes: { type: "button" }, style: {} },
        },
        {
          attributes: { "data-active": "" },
          written: {
            classes: ["wui-app-bar__link"],
            attributes: { type: "button", "data-active": "", "aria-current": "page" },
            style: {},
          },
        },
        {
          attributes: { "data-active": "false" },
          written: { classes: ["wui-app-bar__link"], attributes: { type: "button" }, style: {} },
        },
      ],
    },
    actions: {
      tag: "div",
      cases: [
        {
          attributes: {},
          written: { classes: ["wui-app-bar__actions"], attributes: {}, style: {} },
        },
      ],
    },
  },
});
