/*
 * An app bar: the page's header (a banner landmark) holding its brand, its navigation and its
 * actions. The current page's link says so.
 */
import { blueprint, ifElse, none, prop } from "../format";
import { paddingClass, paddingProp } from "./shared";

export const appBar = blueprint({
  name: "AppBar",
  parts: {
    AppBar: {
      childrenDescription: "Brand, navigation and action parts of the application bar.",
      tag: "header",
      class: ["wui-app-bar", paddingClass],
      props: {
        ...paddingProp,
        position: {
          type: { oneOf: ["static", "sticky", "fixed"] },
          default: "sticky",
          description: "How it stays on the page as it scrolls.",
        },
        color: {
          type: { oneOf: ["surface", "primary", "transparent"] },
          default: "surface",
          description: "Its background.",
        },
      },
      attrs: { "data-position": prop("position"), "data-color": prop("color") },
    },
    AppBarBrand: {
      childrenDescription: "Application identity, such as a name or logo.",
      description: "Its brand.",
      tag: "div",
      class: ["wui-app-bar__brand"],
    },
    AppBarNav: {
      childrenDescription: "Navigation links within the application bar.",
      description: "Its navigation: name it with `aria-label`.",
      tag: "nav",
      class: ["wui-app-bar__nav"],
    },
    AppBarLink: {
      childrenDescription: "Label or other visible content of the navigation link.",
      description: "A page of its navigation, as a button.",
      tag: "button",
      class: ["wui-app-bar__link"],
      props: { active: { type: "boolean", description: "Whether it is the current page." } },
      defaults: { type: "button" },
      attrs: {
        "data-active": ifElse(prop("active"), "", none),
        "aria-current": ifElse(prop("active"), "page", none),
      },
    },
    AppBarActions: {
      childrenDescription: "Controls and other actions at the end of the application bar.",
      description: "Its actions.",
      tag: "div",
      class: ["wui-app-bar__actions"],
    },
  },
});
