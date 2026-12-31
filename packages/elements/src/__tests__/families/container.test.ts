// Generated from packages/core/src/blueprint/components/container.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated 3e2a38d32737b9ba
import { defineContainer } from "../../container";
import { familyTests } from "../run";
import { visualTests } from "../visual";

familyTests("Container");
visualTests("Container", defineContainer, {
  props: { padding: ["padding", null], maxWidth: ["max-width", null] },
  cases: [
    {
      attributes: {},
      written: {
        classes: ["wui-container"],
        attributes: { "data-wui-component": "container", "data-part": "root" },
        style: {},
      },
    },
    {
      attributes: { padding: "none" },
      written: {
        classes: ["wui-container", "wui-p-0"],
        attributes: { "data-wui-component": "container", "data-part": "root" },
        style: {},
      },
    },
    {
      attributes: { "max-width": "24rem" },
      written: {
        classes: ["wui-container"],
        attributes: { "data-wui-component": "container", "data-part": "root" },
        style: { "max-inline-size": "24rem" },
      },
    },
  ],
  parts: {},
});
