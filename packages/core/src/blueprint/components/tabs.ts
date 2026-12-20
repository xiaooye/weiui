import { asModel, asProp, blueprint, model, prop, slot } from "../format";
import { partNaming } from "./shared";

const value = { type: "string", required: true } as const;

export const tabs = blueprint({
  name: "Tabs",
  controller: "Tabs",
  options: {
    value: asModel(),
    orientation: asProp(),
    activationMode: asProp(),
    loop: asProp(),
  },
  parts: {
    Tabs: {
      tag: "div",
      part: "root",
      class: ["wui-tabs"],
      children: [slot({ scope: { value: model("value") } })],
    },
    TabsList: {
      childrenDescription: "TabsTrigger parts forming the tab list.",
      description:
        "The list of tabs: name it with `aria-label` or `aria-labelledby`, on it or on the tabs.",
      tag: "div",
      part: "list",
      class: ["wui-tabs__list"],
      defaults: partNaming,
    },
    TabsTrigger: {
      childrenDescription: "Visible label of this tab.",
      tag: "button",
      part: "trigger",
      class: ["wui-tabs__trigger"],
      args: [prop("value"), prop("disabled")],
      props: {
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
      class: ["wui-tabs__content"],
      args: [prop("value")],
      props: { value: { ...value, description: "The value of the tab whose panel it is." } },
    },
  },
});
