// Generated from packages/core/src/blueprint/components/visually-hidden.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated 9894f20b4cf29355
import { defineVisuallyHidden } from "../../visually-hidden";
import { familyTests } from "../run";
import { visualTests } from "../visual";

familyTests("VisuallyHidden");
visualTests("VisuallyHidden", defineVisuallyHidden, {
  props: {},
  cases: [
    {
      attributes: {},
      written: {
        classes: ["wui-sr-only"],
        attributes: { "data-wui-component": "visually-hidden", "data-part": "root" },
        style: {},
      },
    },
  ],
  parts: {},
});
