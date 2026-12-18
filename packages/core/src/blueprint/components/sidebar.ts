/*
 * A sidebar: its toggle narrows it to its items' icons and widens it again (`v-model:collapsed`).
 * Its items are buttons; the owner marks the current page's (`active`).
 */
import {
  asModel,
  blueprint,
  call,
  core,
  el,
  element,
  fallback,
  get,
  ifElse,
  own,
  prop,
  provided,
  setOwn,
  slot,
  slotted,
  text,
  when,
} from "../format";

export const sidebar = blueprint({
  name: "Sidebar",
  controller: "Sidebar",
  options: { collapsed: asModel({ current: call("isCollapsed") }) },
  parts: {
    Sidebar: { tag: "aside", part: "root", class: ["wui-sidebar"] },
    SidebarHeader: { tag: "div", class: ["wui-sidebar__header"] },
    SidebarContent: { tag: "div", class: ["wui-sidebar__content"] },
    SidebarFooter: { tag: "div", class: ["wui-sidebar__footer"] },
    SidebarTrigger: {
      description: 'The button that narrows and widens the sidebar: named "Toggle sidebar".',
      tag: "button",
      part: "trigger",
      class: ["wui-sidebar__trigger"],
      defaults: { "aria-label": get(provided("strings", "sidebar"), "toggle") },
      children: [
        slot({
          fallback: [
            el("span", {
              class: ["wui-sidebar__trigger-icon"],
              attrs: { "aria-hidden": "true" },
              children: [text(ifElse(call("isCollapsed"), "☰", "←"))],
            }),
          ],
        }),
      ],
    },
    SidebarItem: {
      description: "An item: a button named by its label, which stays its name while collapsed.",
      tag: "button",
      part: "item",
      class: ["wui-sidebar__item"],
      defaults: { type: "button" },
      // A link of the consumer's (a router's) can be the item: it keeps its own content.
      asChild: true,
      // Its name while collapsed, when its label is hidden: its tooltip, else its label's text.
      args: [{ active: prop("active"), label: fallback(prop("tooltip"), own("label")) }],
      // Its label's text, as it reads on the page.
      own: { label: "" },
      effects: [
        { afterRender: true, run: setOwn("label", core("textContentOf", element("label"))) },
      ],
      props: {
        active: { type: "boolean", description: "The current page's item: `aria-current`." },
        tooltip: {
          type: "string",
          description: "Its name while the sidebar is collapsed. Default: its label's text.",
        },
      },
      children: [
        when(slotted("icon"), [
          el("span", {
            class: ["wui-sidebar__icon"],
            attrs: { "aria-hidden": "true" },
            children: [slot({ name: "icon" })],
          }),
        ]),
        el("span", { ref: "label", class: ["wui-sidebar__label"], children: [slot()] }),
      ],
    },
    SidebarGroup: { tag: "div", part: "group", class: ["wui-sidebar__group"] },
    SidebarGroupLabel: { tag: "div", class: ["wui-sidebar__group-label"] },
  },
});
