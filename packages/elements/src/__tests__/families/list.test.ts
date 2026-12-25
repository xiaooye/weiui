// Generated from packages/core/src/blueprint/components/list.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated f7a6ae67cc24ec22
import { defineList } from "../../list";
import { familyTests } from "../run";
import { visualTests } from "../visual";

familyTests("List");
visualTests("List", defineList, {
  props: { density: ["density", "comfortable"], label: ["label", null] },
  cases: [
    {
      attributes: {},
      written: {
        classes: ["wui-list"],
        attributes: {
          role: "list",
          "data-wui-component": "list",
          "data-part": "root",
          "data-density": "comfortable",
        },
        style: {},
      },
    },
    {
      attributes: { density: "dense" },
      written: {
        classes: ["wui-list"],
        attributes: {
          role: "list",
          "data-wui-component": "list",
          "data-part": "root",
          "data-density": "dense",
        },
        style: {},
      },
    },
    {
      attributes: { density: "comfortable" },
      written: {
        classes: ["wui-list"],
        attributes: {
          role: "list",
          "data-wui-component": "list",
          "data-part": "root",
          "data-density": "comfortable",
        },
        style: {},
      },
    },
    {
      attributes: { density: "relaxed" },
      written: {
        classes: ["wui-list"],
        attributes: {
          role: "list",
          "data-wui-component": "list",
          "data-part": "root",
          "data-density": "relaxed",
        },
        style: {},
      },
    },
    {
      attributes: { label: "24rem" },
      written: {
        classes: ["wui-list"],
        attributes: {
          role: "list",
          "aria-label": "24rem",
          "data-wui-component": "list",
          "data-part": "root",
          "data-density": "comfortable",
        },
        style: {},
      },
    },
  ],
  parts: {},
});
