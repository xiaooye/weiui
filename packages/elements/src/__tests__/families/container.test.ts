// Generated from packages/core/src/blueprint/components/container.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated c405b6859a3e6c77
import { defineContainer } from "../../container";
import { familyTests } from "../run";
import { visualTests } from "../visual";

familyTests("Container");
visualTests("Container", defineContainer, {
  props: { maxWidth: ["max-width", null] },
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
