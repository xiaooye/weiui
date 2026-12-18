// Generated from packages/core/src/blueprint/components/grid.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated acbd6069e3697eee
import { defineGrid } from "../../grid";
import { familyTests } from "../run";
import { visualTests } from "../visual";

familyTests("Grid");
visualTests("Grid", defineGrid, {
  props: { columns: ["columns", null], gap: ["gap", null] },
  cases: [
    {
      attributes: {},
      written: {
        classes: ["wui-grid"],
        attributes: { "data-wui-component": "grid", "data-part": "root" },
        style: {},
      },
    },
    {
      attributes: { columns: "3" },
      written: {
        classes: ["wui-grid"],
        attributes: { "data-wui-component": "grid", "data-part": "root" },
        style: { "grid-template-columns": "repeat(3, 1fr)" },
      },
    },
    {
      attributes: { columns: "1fr 2fr" },
      written: {
        classes: ["wui-grid"],
        attributes: { "data-wui-component": "grid", "data-part": "root" },
        style: { "grid-template-columns": "1fr 2fr" },
      },
    },
    {
      attributes: { gap: "3" },
      written: {
        classes: ["wui-grid"],
        attributes: { "data-wui-component": "grid", "data-part": "root" },
        style: { gap: "var(--wui-spacing-3)" },
      },
    },
  ],
  parts: {},
});
