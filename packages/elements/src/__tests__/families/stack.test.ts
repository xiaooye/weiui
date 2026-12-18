// Generated from packages/core/src/blueprint/components/stack.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated 0372932d0c4f947c
import { defineStack } from "../../stack";
import { familyTests } from "../run";
import { visualTests } from "../visual";

familyTests("Stack");
visualTests("Stack", defineStack, {
  props: { gap: ["gap", null], direction: ["direction", "column"], wrap: ["wrap", false] },
  cases: [
    {
      attributes: {},
      written: {
        classes: ["wui-stack"],
        attributes: { "data-wui-component": "stack", "data-part": "root" },
        style: {},
      },
    },
    {
      attributes: { gap: "3" },
      written: {
        classes: ["wui-stack"],
        attributes: { "data-wui-component": "stack", "data-part": "root" },
        style: { gap: "var(--wui-spacing-3)" },
      },
    },
    {
      attributes: { direction: "column" },
      written: {
        classes: ["wui-stack"],
        attributes: { "data-wui-component": "stack", "data-part": "root" },
        style: {},
      },
    },
    {
      attributes: { direction: "row" },
      written: {
        classes: ["wui-stack", "wui-stack--row"],
        attributes: { "data-wui-component": "stack", "data-part": "root" },
        style: {},
      },
    },
    {
      attributes: { wrap: "" },
      written: {
        classes: ["wui-stack", "wui-stack--wrap"],
        attributes: { "data-wui-component": "stack", "data-part": "root" },
        style: {},
      },
    },
    {
      attributes: { wrap: "false" },
      written: {
        classes: ["wui-stack"],
        attributes: { "data-wui-component": "stack", "data-part": "root" },
        style: {},
      },
    },
  ],
  parts: {},
});
