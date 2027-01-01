// Generated from packages/core/src/blueprint/components/text.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated ba30336a8a7dbcec
import { defineText } from "../../text";
import { familyTests } from "../run";
import { visualTests } from "../visual";

familyTests("Text");
visualTests("Text", defineText, {
  props: {
    size: ["size", "base"],
    color: ["color", "foreground"],
    weight: ["weight", null],
    leading: ["leading", null],
    numeric: ["numeric", null],
    strike: ["strike", null],
    padding: ["padding", null],
    lines: ["lines", null],
    wrap: ["wrap", null],
    align: ["align", null],
    textFocus: ["text-focus", null],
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
      attributes: { size: "2xl" },
      written: {
        classes: ["wui-text", "wui-text--2xl"],
        attributes: { "data-wui-component": "text", "data-part": "root" },
        style: {},
      },
    },
    {
      attributes: { size: "4xl" },
      written: {
        classes: ["wui-text", "wui-text--4xl"],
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
      attributes: { color: "warning" },
      written: {
        classes: ["wui-text", "wui-text--base", "wui-text--warning"],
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
      attributes: { leading: "tight" },
      written: {
        classes: ["wui-text", "wui-text--base", "wui-text--leading-tight"],
        attributes: { "data-wui-component": "text", "data-part": "root" },
        style: {},
      },
    },
    {
      attributes: { leading: "normal" },
      written: {
        classes: ["wui-text", "wui-text--base", "wui-text--leading-normal"],
        attributes: { "data-wui-component": "text", "data-part": "root" },
        style: {},
      },
    },
    {
      attributes: { leading: "relaxed" },
      written: {
        classes: ["wui-text", "wui-text--base", "wui-text--leading-relaxed"],
        attributes: { "data-wui-component": "text", "data-part": "root" },
        style: {},
      },
    },
    {
      attributes: { leading: "loose" },
      written: {
        classes: ["wui-text", "wui-text--base", "wui-text--leading-loose"],
        attributes: { "data-wui-component": "text", "data-part": "root" },
        style: {},
      },
    },
    {
      attributes: { numeric: "" },
      written: {
        classes: ["wui-text", "wui-text--base", "wui-text--numeric"],
        attributes: { "data-wui-component": "text", "data-part": "root" },
        style: {},
      },
    },
    {
      attributes: { numeric: "false" },
      written: {
        classes: ["wui-text", "wui-text--base"],
        attributes: { "data-wui-component": "text", "data-part": "root" },
        style: {},
      },
    },
    {
      attributes: { strike: "" },
      written: {
        classes: ["wui-text", "wui-text--base", "wui-text--strike"],
        attributes: { "data-wui-component": "text", "data-part": "root" },
        style: {},
      },
    },
    {
      attributes: { strike: "false" },
      written: {
        classes: ["wui-text", "wui-text--base"],
        attributes: { "data-wui-component": "text", "data-part": "root" },
        style: {},
      },
    },
    {
      attributes: { padding: "0" },
      written: {
        classes: ["wui-text", "wui-text--base"],
        attributes: { "data-wui-component": "text", "data-part": "root" },
        style: { padding: "var(--wui-spacing-0)" },
      },
    },
    {
      attributes: { padding: "0.5" },
      written: {
        classes: ["wui-text", "wui-text--base"],
        attributes: { "data-wui-component": "text", "data-part": "root" },
        style: { padding: "var(--wui-spacing-0\\.5)" },
      },
    },
    {
      attributes: { padding: "1" },
      written: {
        classes: ["wui-text", "wui-text--base"],
        attributes: { "data-wui-component": "text", "data-part": "root" },
        style: { padding: "var(--wui-spacing-1)" },
      },
    },
    {
      attributes: { padding: "1.5" },
      written: {
        classes: ["wui-text", "wui-text--base"],
        attributes: { "data-wui-component": "text", "data-part": "root" },
        style: { padding: "var(--wui-spacing-1\\.5)" },
      },
    },
    {
      attributes: { padding: "2" },
      written: {
        classes: ["wui-text", "wui-text--base"],
        attributes: { "data-wui-component": "text", "data-part": "root" },
        style: { padding: "var(--wui-spacing-2)" },
      },
    },
    {
      attributes: { padding: "2.5" },
      written: {
        classes: ["wui-text", "wui-text--base"],
        attributes: { "data-wui-component": "text", "data-part": "root" },
        style: { padding: "var(--wui-spacing-2\\.5)" },
      },
    },
    {
      attributes: { padding: "3" },
      written: {
        classes: ["wui-text", "wui-text--base"],
        attributes: { "data-wui-component": "text", "data-part": "root" },
        style: { padding: "var(--wui-spacing-3)" },
      },
    },
    {
      attributes: { padding: "3.5" },
      written: {
        classes: ["wui-text", "wui-text--base"],
        attributes: { "data-wui-component": "text", "data-part": "root" },
        style: { padding: "var(--wui-spacing-3\\.5)" },
      },
    },
    {
      attributes: { padding: "4" },
      written: {
        classes: ["wui-text", "wui-text--base"],
        attributes: { "data-wui-component": "text", "data-part": "root" },
        style: { padding: "var(--wui-spacing-4)" },
      },
    },
    {
      attributes: { padding: "5" },
      written: {
        classes: ["wui-text", "wui-text--base"],
        attributes: { "data-wui-component": "text", "data-part": "root" },
        style: { padding: "var(--wui-spacing-5)" },
      },
    },
    {
      attributes: { padding: "6" },
      written: {
        classes: ["wui-text", "wui-text--base"],
        attributes: { "data-wui-component": "text", "data-part": "root" },
        style: { padding: "var(--wui-spacing-6)" },
      },
    },
    {
      attributes: { padding: "8" },
      written: {
        classes: ["wui-text", "wui-text--base"],
        attributes: { "data-wui-component": "text", "data-part": "root" },
        style: { padding: "var(--wui-spacing-8)" },
      },
    },
    {
      attributes: { padding: "10" },
      written: {
        classes: ["wui-text", "wui-text--base"],
        attributes: { "data-wui-component": "text", "data-part": "root" },
        style: { padding: "var(--wui-spacing-10)" },
      },
    },
    {
      attributes: { padding: "12" },
      written: {
        classes: ["wui-text", "wui-text--base"],
        attributes: { "data-wui-component": "text", "data-part": "root" },
        style: { padding: "var(--wui-spacing-12)" },
      },
    },
    {
      attributes: { padding: "16" },
      written: {
        classes: ["wui-text", "wui-text--base"],
        attributes: { "data-wui-component": "text", "data-part": "root" },
        style: { padding: "var(--wui-spacing-16)" },
      },
    },
    {
      attributes: { padding: "20" },
      written: {
        classes: ["wui-text", "wui-text--base"],
        attributes: { "data-wui-component": "text", "data-part": "root" },
        style: { padding: "var(--wui-spacing-20)" },
      },
    },
    {
      attributes: { padding: "24" },
      written: {
        classes: ["wui-text", "wui-text--base"],
        attributes: { "data-wui-component": "text", "data-part": "root" },
        style: { padding: "var(--wui-spacing-24)" },
      },
    },
    {
      attributes: { lines: "3" },
      written: {
        classes: ["wui-text", "wui-text--base", "wui-lines"],
        attributes: { "data-wui-component": "text", "data-part": "root" },
        style: { "--wui-lines": "3" },
      },
    },
    {
      attributes: { wrap: "anywhere" },
      written: {
        classes: ["wui-text", "wui-text--base", "wui-wrap-anywhere"],
        attributes: { "data-wui-component": "text", "data-part": "root" },
        style: {},
      },
    },
    {
      attributes: { wrap: "pre-wrap" },
      written: {
        classes: ["wui-text", "wui-text--base", "wui-wrap-pre"],
        attributes: { "data-wui-component": "text", "data-part": "root" },
        style: {},
      },
    },
    {
      attributes: { align: "start" },
      written: {
        classes: ["wui-text", "wui-text--base", "wui-text-start"],
        attributes: { "data-wui-component": "text", "data-part": "root" },
        style: {},
      },
    },
    {
      attributes: { align: "center" },
      written: {
        classes: ["wui-text", "wui-text--base", "wui-text-center"],
        attributes: { "data-wui-component": "text", "data-part": "root" },
        style: {},
      },
    },
    {
      attributes: { align: "end" },
      written: {
        classes: ["wui-text", "wui-text--base", "wui-text-end"],
        attributes: { "data-wui-component": "text", "data-part": "root" },
        style: {},
      },
    },
    {
      attributes: { "text-focus": "" },
      written: {
        classes: ["wui-text", "wui-text--base", "wui-text--turn"],
        attributes: { "data-wui-component": "text", "data-part": "root" },
        style: {},
      },
    },
    {
      attributes: { "text-focus": "false" },
      written: {
        classes: ["wui-text", "wui-text--base", "wui-text--turn", "wui-text--waiting"],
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
