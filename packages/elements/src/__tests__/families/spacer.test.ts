// Generated from packages/core/src/blueprint/components/spacer.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated 7d4d53802b503aed
import { defineSpacer } from "../../spacer";
import { familyTests } from "../run";
import { visualTests } from "../visual";

familyTests("Spacer");
visualTests("Spacer", defineSpacer, {
  props: {},
  cases: [
    {
      attributes: {},
      written: {
        classes: ["wui-spacer"],
        attributes: { "data-wui-component": "spacer", "data-part": "root", "aria-hidden": "true" },
        style: {},
      },
    },
  ],
  parts: {},
});
