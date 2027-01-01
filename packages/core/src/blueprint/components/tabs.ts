import {
  asModel,
  asProp,
  blueprint,
  core,
  element,
  eq,
  model,
  prop,
  rootProp,
  slot,
} from "../format";
import { paddingClass, paddingProp, partNaming } from "./shared";

const value = { type: "string", required: true } as const;

/** Each part carries the look itself: tabs inside a panel keep their own. */
const plain = (part: string) => ({
  class: `wui-tabs__${part}--plain`,
  when: eq(rootProp("variant"), "plain"),
});

export const tabs = blueprint({
  name: "Tabs",
  controller: "Tabs",
  options: {
    value: asModel(),
    orientation: asProp(),
    activationMode: asProp(),
    loop: asProp(),
    detached: asProp(),
  },
  parts: {
    Tabs: {
      tag: "div",
      part: "root",
      class: ["wui-tabs"],
      variants: { variant: { segmented: "", plain: "wui-tabs--plain" } },
      defaultVariants: { variant: "segmented" },
      variantDescriptions: {
        variant:
          "`segmented`: tabs in a tray, the selected one raised. `plain`: words alone, the selected one darker and bolder, with its panel right under them, unpadded and as tall as the space left.",
      },
      children: [slot({ scope: { value: model("value") } })],
    },
    TabsList: {
      childrenDescription: "TabsTrigger parts forming the tab list.",
      description:
        "The list of tabs: name it with `aria-label` or `aria-labelledby`, on it or on the tabs.",
      tag: "div",
      part: "list",
      class: ["wui-tabs__list", plain("list")],
      variants: { overflow: { wrap: "", scroll: "wui-tabs__list--scroll" } },
      defaultVariants: { overflow: "wrap" },
      variantDescriptions: {
        overflow:
          "Tabs that do not fit wrap onto another row, or `scroll` sideways in one: that row fades where there is more, and the selected tab comes into view by itself.",
      },
      defaults: partNaming,
      effects: [
        { while: eq(prop("overflow"), "scroll"), run: core("keepTabInView", element("self")) },
      ],
    },
    TabsTrigger: {
      childrenDescription: "Visible label of this tab.",
      tag: "button",
      part: "trigger",
      class: ["wui-tabs__trigger", plain("trigger"), paddingClass],
      args: [prop("value"), prop("disabled")],
      props: {
        ...paddingProp,
        value: { ...value, description: "The value of the tab, unique in its tabs." },
        disabled: {
          type: "boolean",
          description: "@remarks Prevents the tab from receiving focus or being activated.",
        },
      },
    },
    TabsContent: {
      childrenDescription: "Panel content associated with the tab.",
      tag: "div",
      part: "content",
      class: ["wui-tabs__content", plain("content"), paddingClass],
      args: [prop("value")],
      props: {
        ...paddingProp,
        value: { ...value, description: "The value of the tab whose panel it is." },
      },
    },
  },
});
