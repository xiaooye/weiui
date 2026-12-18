// Generated from packages/core/src/blueprint/components/divider.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated 5792308fe963d66b
import { defineDivider } from "../../divider";
import { familyTests } from "../run";
import { visualTests } from "../visual";

familyTests("Divider");
visualTests("Divider", defineDivider, {
  props: { orientation: ["orientation", "horizontal"] },
  cases: [
    {
      attributes: {},
      written: {
        classes: ["wui-divider"],
        attributes: {
          role: "separator",
          "data-wui-component": "divider",
          "data-part": "root",
          "aria-orientation": "horizontal",
        },
        style: {},
      },
    },
    {
      attributes: { orientation: "horizontal" },
      written: {
        classes: ["wui-divider"],
        attributes: {
          role: "separator",
          "data-wui-component": "divider",
          "data-part": "root",
          "aria-orientation": "horizontal",
        },
        style: {},
      },
    },
    {
      attributes: { orientation: "vertical" },
      written: {
        classes: ["wui-divider", "wui-divider--vertical"],
        attributes: {
          role: "separator",
          "data-wui-component": "divider",
          "data-part": "root",
          "aria-orientation": "vertical",
        },
        style: {},
      },
    },
  ],
  parts: {},
});
