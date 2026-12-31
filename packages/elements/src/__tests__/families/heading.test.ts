// Generated from packages/core/src/blueprint/components/heading.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated 0266daa0d3b6052f
import { defineHeading } from "../../heading";
import { familyTests } from "../run";
import { visualTests } from "../visual";

familyTests("Heading");
visualTests("Heading", defineHeading, {
  props: {
    level: ["level", 2],
    size: ["size", null],
    at: ["at", null],
    lines: ["lines", null],
    wrap: ["wrap", null],
    align: ["align", null],
  },
  root: {
    tag: "h2",
    byTag: {
      h1: {
        classes: ["wui-heading", "wui-heading--1"],
        attributes: { "data-wui-component": "heading", "data-part": "root" },
        style: {},
      },
      h2: {
        classes: ["wui-heading", "wui-heading--2"],
        attributes: { "data-wui-component": "heading", "data-part": "root" },
        style: {},
      },
      h3: {
        classes: ["wui-heading", "wui-heading--3"],
        attributes: { "data-wui-component": "heading", "data-part": "root" },
        style: {},
      },
      h4: {
        classes: ["wui-heading", "wui-heading--4"],
        attributes: { "data-wui-component": "heading", "data-part": "root" },
        style: {},
      },
      h5: {
        classes: ["wui-heading", "wui-heading--5"],
        attributes: { "data-wui-component": "heading", "data-part": "root" },
        style: {},
      },
      h6: {
        classes: ["wui-heading", "wui-heading--6"],
        attributes: { "data-wui-component": "heading", "data-part": "root" },
        style: {},
      },
    },
  },
  cases: [
    {
      attributes: {},
      written: {
        classes: ["wui-heading", "wui-heading--2"],
        attributes: { "data-wui-component": "heading", "data-part": "root" },
        style: {},
      },
    },
    {
      attributes: { level: "1" },
      written: {
        classes: ["wui-heading", "wui-heading--1"],
        attributes: { "data-wui-component": "heading", "data-part": "root" },
        style: {},
      },
    },
    {
      attributes: { level: "2" },
      written: {
        classes: ["wui-heading", "wui-heading--2"],
        attributes: { "data-wui-component": "heading", "data-part": "root" },
        style: {},
      },
    },
    {
      attributes: { level: "3" },
      written: {
        classes: ["wui-heading", "wui-heading--3"],
        attributes: { "data-wui-component": "heading", "data-part": "root" },
        style: {},
      },
    },
    {
      attributes: { level: "4" },
      written: {
        classes: ["wui-heading", "wui-heading--4"],
        attributes: { "data-wui-component": "heading", "data-part": "root" },
        style: {},
      },
    },
    {
      attributes: { level: "5" },
      written: {
        classes: ["wui-heading", "wui-heading--5"],
        attributes: { "data-wui-component": "heading", "data-part": "root" },
        style: {},
      },
    },
    {
      attributes: { level: "6" },
      written: {
        classes: ["wui-heading", "wui-heading--6"],
        attributes: { "data-wui-component": "heading", "data-part": "root" },
        style: {},
      },
    },
    {
      attributes: { size: "2" },
      written: {
        classes: ["wui-heading", "wui-heading--2"],
        attributes: { "data-wui-component": "heading", "data-part": "root" },
        style: {},
      },
    },
    {
      attributes: { size: "3" },
      written: {
        classes: ["wui-heading", "wui-heading--3"],
        attributes: { "data-wui-component": "heading", "data-part": "root" },
        style: {},
      },
    },
    {
      attributes: { size: "4" },
      written: {
        classes: ["wui-heading", "wui-heading--4"],
        attributes: { "data-wui-component": "heading", "data-part": "root" },
        style: {},
      },
    },
    {
      attributes: { size: "5" },
      written: {
        classes: ["wui-heading", "wui-heading--5"],
        attributes: { "data-wui-component": "heading", "data-part": "root" },
        style: {},
      },
    },
    {
      attributes: { size: "display" },
      written: {
        classes: ["wui-heading", "wui-heading--display"],
        attributes: { "data-wui-component": "heading", "data-part": "root" },
        style: {},
      },
    },
    {
      attributes: {
        at: '{"sm":{"gap":4,"columns":2,"columnSpan":2,"grow":1},"xl":{"rowGap":6,"alignItems":"center"}}',
      },
      written: {
        classes: ["wui-heading", "wui-heading--2"],
        attributes: { "data-wui-component": "heading", "data-part": "root", "data-at": "sm xl" },
        style: {},
      },
    },
    {
      attributes: { lines: "3" },
      written: {
        classes: ["wui-heading", "wui-heading--2", "wui-lines"],
        attributes: { "data-wui-component": "heading", "data-part": "root" },
        style: { "--wui-lines": "3" },
      },
    },
    {
      attributes: { wrap: "anywhere" },
      written: {
        classes: ["wui-heading", "wui-heading--2", "wui-wrap-anywhere"],
        attributes: { "data-wui-component": "heading", "data-part": "root" },
        style: {},
      },
    },
    {
      attributes: { wrap: "pre-wrap" },
      written: {
        classes: ["wui-heading", "wui-heading--2", "wui-wrap-pre"],
        attributes: { "data-wui-component": "heading", "data-part": "root" },
        style: {},
      },
    },
    {
      attributes: { align: "start" },
      written: {
        classes: ["wui-heading", "wui-heading--2", "wui-text-start"],
        attributes: { "data-wui-component": "heading", "data-part": "root" },
        style: {},
      },
    },
    {
      attributes: { align: "center" },
      written: {
        classes: ["wui-heading", "wui-heading--2", "wui-text-center"],
        attributes: { "data-wui-component": "heading", "data-part": "root" },
        style: {},
      },
    },
    {
      attributes: { align: "end" },
      written: {
        classes: ["wui-heading", "wui-heading--2", "wui-text-end"],
        attributes: { "data-wui-component": "heading", "data-part": "root" },
        style: {},
      },
    },
  ],
  parts: {},
});
