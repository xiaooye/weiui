// Generated from packages/core/src/blueprint/components/aspect-ratio.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated 92757d7fe7b05c47
import { defineAspectRatio } from "../../aspect-ratio";
import { familyTests } from "../run";
import { visualTests } from "../visual";

familyTests("AspectRatio");
visualTests("AspectRatio", defineAspectRatio, {
  props: { ratio: ["ratio", 1.7777777777777777] },
  cases: [
    {
      attributes: {},
      written: {
        classes: ["wui-aspect-ratio"],
        attributes: { "data-wui-component": "aspect-ratio", "data-part": "root" },
        style: { "aspect-ratio": "1.7777777777777777" },
      },
    },
    {
      attributes: { ratio: "3" },
      written: {
        classes: ["wui-aspect-ratio"],
        attributes: { "data-wui-component": "aspect-ratio", "data-part": "root" },
        style: { "aspect-ratio": "3" },
      },
    },
  ],
  parts: {},
});
