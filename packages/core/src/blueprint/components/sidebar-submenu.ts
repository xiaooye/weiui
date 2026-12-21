/*
 * A sidebar's submenu: a button that shows and hides a group of items, named by it
 * (`v-model:open`).
 */
import { asModel, blueprint, call, el, fixed, prop, slot, slotted, text, when } from "../format";

export const sidebarSubMenu = blueprint({
  name: "SidebarSubMenu",
  controller: "SidebarSubmenu",
  options: {
    open: asModel({ current: call("isOpen") }),
    closedContent: fixed("unmounted", "The items are rendered only while the submenu is open."),
  },
  parts: {
    SidebarSubMenu: {
      childrenDescription: "Nested menu items shown within the collapsible submenu.",
      tag: "div",
      part: "submenu",
      class: ["wui-sidebar__submenu"],
      props: {
        label: {
          type: "string",
          description: "Its button's label; the `label` slot can stand in.",
        },
      },
      children: [
        el("button", {
          part: "submenuTrigger",
          class: ["wui-sidebar__item", "wui-sidebar__submenu-trigger"],
          children: [
            when(slotted("icon"), [
              el("span", {
                class: ["wui-sidebar__icon"],
                attrs: { "aria-hidden": "true" },
                children: [slot({ name: "icon" })],
              }),
            ]),
            el("span", {
              class: ["wui-sidebar__label"],
              children: [slot({ name: "label", fallback: [text(prop("label"))] })],
            }),
            el("span", {
              part: "submenuIndicator",
              class: ["wui-sidebar__submenu-chevron"],
              children: ["▸"],
            }),
          ],
        }),
        when(call("isOpen"), [
          el("div", {
            part: "submenuContent",
            class: ["wui-sidebar__submenu-children"],
            children: [slot()],
          }),
        ]),
      ],
    },
  },
});
