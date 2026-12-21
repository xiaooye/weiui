// Generated from packages/core/src/blueprint/components/text.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated 29f62af8b481c6a2
import { defineText } from "../../text";
import { familyTests } from "../run";
import { visualTests } from "../visual";

familyTests("Text");
visualTests("Text", defineText, {
  props: {
    size: ["size", "base"],
    color: ["color", "foreground"],
    weight: ["weight", null],
    as: ["as", "p"],
  },
  root: {
    tag: "p",
    byTag: {
      p: {
        classes: ["wui-text", "wui-text--base"],
        attributes: { "data-wui-component": "text", "data-part": "root" },
        style: {},
      },
      span: {
        classes: ["wui-text", "wui-text--base"],
        attributes: { "data-wui-component": "text", "data-part": "root" },
        style: {},
      },
      div: {
        classes: ["wui-text", "wui-text--base"],
        attributes: { "data-wui-component": "text", "data-part": "root" },
        style: {},
      },
    },
  },
  cases: [
    {
      attributes: {},
      written: {
        classes: ["wui-text", "wui-text--base"],
        attributes: { "data-wui-component": "text", "data-part": "root" },
        style: {},
      },
    },
    {
      attributes: { size: "xs" },
      written: {
        classes: ["wui-text", "wui-text--xs"],
        attributes: { "data-wui-component": "text", "data-part": "root" },
        style: {},
      },
    },
    {
      attributes: { size: "sm" },
      written: {
        classes: ["wui-text", "wui-text--sm"],
        attributes: { "data-wui-component": "text", "data-part": "root" },
        style: {},
      },
    },
    {
      attributes: { size: "base" },
      written: {
        classes: ["wui-text", "wui-text--base"],
        attributes: { "data-wui-component": "text", "data-part": "root" },
        style: {},
      },
    },
    {
      attributes: { size: "lg" },
      written: {
        classes: ["wui-text", "wui-text--lg"],
        attributes: { "data-wui-component": "text", "data-part": "root" },
        style: {},
      },
    },
    {
      attributes: { size: "xl" },
      written: {
        classes: ["wui-text", "wui-text--xl"],
        attributes: { "data-wui-component": "text", "data-part": "root" },
        style: {},
      },
    },
    {
      attributes: { color: "foreground" },
      written: {
        classes: ["wui-text", "wui-text--base"],
        attributes: { "data-wui-component": "text", "data-part": "root" },
        style: {},
      },
    },
    {
      attributes: { color: "muted" },
      written: {
        classes: ["wui-text", "wui-text--base", "wui-text--muted"],
        attributes: { "data-wui-component": "text", "data-part": "root" },
        style: {},
      },
    },
    {
      attributes: { color: "primary" },
      written: {
        classes: ["wui-text", "wui-text--base", "wui-text--primary"],
        attributes: { "data-wui-component": "text", "data-part": "root" },
        style: {},
      },
    },
    {
      attributes: { color: "destructive" },
      written: {
        classes: ["wui-text", "wui-text--base", "wui-text--destructive"],
        attributes: { "data-wui-component": "text", "data-part": "root" },
        style: {},
      },
    },
    {
      attributes: { color: "success" },
      written: {
        classes: ["wui-text", "wui-text--base", "wui-text--success"],
        attributes: { "data-wui-component": "text", "data-part": "root" },
        style: {},
      },
    },
    {
      attributes: { weight: "regular" },
      written: {
        classes: ["wui-text", "wui-text--base", "wui-text--weight-regular"],
        attributes: { "data-wui-component": "text", "data-part": "root" },
        style: {},
      },
    },
    {
      attributes: { weight: "medium" },
      written: {
        classes: ["wui-text", "wui-text--base", "wui-text--weight-medium"],
        attributes: { "data-wui-component": "text", "data-part": "root" },
        style: {},
      },
    },
    {
      attributes: { weight: "semibold" },
      written: {
        classes: ["wui-text", "wui-text--base", "wui-text--weight-semibold"],
        attributes: { "data-wui-component": "text", "data-part": "root" },
        style: {},
      },
    },
    {
      attributes: { weight: "bold" },
      written: {
        classes: ["wui-text", "wui-text--base", "wui-text--weight-bold"],
        attributes: { "data-wui-component": "text", "data-part": "root" },
        style: {},
      },
    },
    {
      attributes: { as: "p" },
      written: {
        classes: ["wui-text", "wui-text--base"],
        attributes: { "data-wui-component": "text", "data-part": "root" },
        style: {},
      },
    },
    {
      attributes: { as: "span" },
      written: {
        classes: ["wui-text", "wui-text--base"],
        attributes: { "data-wui-component": "text", "data-part": "root" },
        style: {},
      },
    },
    {
      attributes: { as: "div" },
      written: {
        classes: ["wui-text", "wui-text--base"],
        attributes: { "data-wui-component": "text", "data-part": "root" },
        style: {},
      },
    },
  ],
  parts: {},
});
