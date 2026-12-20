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
  item,
  own,
  partId,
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
    Sidebar: {
      childrenDescription: "Sidebar header, content and footer regions.",
      tag: "aside",
      part: "root",
      class: ["wui-sidebar"],
    },
    SidebarHeader: {
      childrenDescription: "Content at the top of the sidebar.",
      tag: "div",
      part: "header",
      class: ["wui-sidebar__header"],
    },
    SidebarContent: {
      childrenDescription: "Navigation groups and other scrollable sidebar content.",
      tag: "div",
      part: "content",
      class: ["wui-sidebar__content"],
    },
    SidebarFooter: {
      childrenDescription: "Content at the bottom of the sidebar.",
      tag: "div",
      part: "footer",
      class: ["wui-sidebar__footer"],
    },
    SidebarTrigger: {
      childrenDescription: "Custom sidebar toggle control content.",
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
      childrenDescription: "Visible content of the sidebar navigation item.",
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
    SidebarGroup: {
      childrenDescription: "Related navigation items and their optional group label.",
      description: "A group of items, labelled by the SidebarGroupLabel inside it.",
      tag: "div",
      part: "group",
      class: ["wui-sidebar__group"],
      // The key its label's ID is made from: this group's own.
      own: { key: partId },
      args: [own("key")],
      provides: ["key"],
    },
    SidebarGroupLabel: {
      childrenDescription: "Visible label for a sidebar navigation group.",
      description: "A heading over a group of items. Inside a SidebarGroup, it names the group.",
      tag: "div",
      part: "groupLabel",
      class: ["wui-sidebar__group-label"],
      args: [item("key", { optional: true })],
    },
  },
});
