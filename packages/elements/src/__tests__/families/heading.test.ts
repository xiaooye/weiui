// Generated from packages/core/src/blueprint/components/heading.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated ea74e52289d7a0cb
import { defineHeading } from "../../heading";
import { familyTests } from "../run";
import { visualTests } from "../visual";

familyTests("Heading");
visualTests("Heading", defineHeading, {
  props: { level: ["level", 2], size: ["size", null], lines: ["lines", null] },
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
      attributes: { lines: "3" },
      written: {
        classes: ["wui-heading", "wui-heading--2", "wui-lines"],
        attributes: { "data-wui-component": "heading", "data-part": "root" },
        style: { "--wui-lines": "3" },
      },
    },
  ],
  parts: {},
});
