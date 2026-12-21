/*
 * A bottom navigation: a row of buttons, one per page, of which one is the current page. Pressing
 * one makes it current (`v-model`).
 */
import {
  and,
  blueprint,
  context,
  defined,
  el,
  eq,
  fallback,
  get,
  ifElse,
  invoke,
  none,
  prop,
  provided,
  slot,
  slotted,
  text,
  when,
} from "../format";

const nav = context("BottomNav");
const active = fallback(
  prop("active"),
  and(defined(prop("value")), eq(get(nav, "value"), prop("value"))),
);

export const bottomNav = blueprint({
  name: "BottomNav",
  parts: {
    BottomNav: {
      childrenDescription: "BottomNavItem parts representing the available destinations.",
      tag: "nav",
      class: ["wui-bottom-nav"],
      props: {
        showLabels: {
          type: { oneOf: ["always", "active", "never"] },
          default: "always",
          description: "When the items show their labels.",
        },
      },
      model: { value: { type: "string", description: "The value of the current page's item." } },
      provides: ["value"],
      defaults: { "aria-label": get(provided("strings", "bottomNav"), "label") },
      attrs: { "data-show-labels": prop("showLabels") },
    },
    BottomNavItem: {
      description: "A page: a button named by its label, its icon and badge drawn only.",
      tag: "button",
      class: ["wui-bottom-nav__item"],
      props: {
        label: { type: "string", required: true, description: "Its name." },
        value: { type: "string", optional: true, description: "Which page it is." },
        active: {
          type: "boolean",
          optional: true,
          description: "Whether it is the current page. Default: whether its value is the nav's.",
        },
      },
      defaults: { type: "button" },
      attrs: {
        "data-active": ifElse(active, "", none),
        "aria-current": ifElse(active, "page", none),
      },
      on: {
        click: ifElse(defined(prop("value")), invoke(get(nav, "setValue"), prop("value")), none),
      },
      children: [
        when(slotted("icon"), [
          el("span", {
            class: ["wui-bottom-nav__icon-wrapper"],
            children: [
              el("span", {
                class: ["wui-bottom-nav__icon"],
                attrs: { "aria-hidden": "true" },
                children: [slot({ name: "icon" })],
              }),
              when(slotted("badge"), [
                el("span", {
                  class: ["wui-bottom-nav__badge"],
                  attrs: { "aria-hidden": "true" },
                  children: [slot({ name: "badge" })],
                }),
              ]),
            ],
          }),
        ]),
        el("span", {
          class: ["wui-bottom-nav__label"],
          attrs: { "data-active": ifElse(active, "", none) },
          children: [text(prop("label"))],
        }),
      ],
    },
  },
});
