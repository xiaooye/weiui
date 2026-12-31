/*
 * A breadcrumb: a navigation holding the trail of pages above this one, as a list. With more
 * items than `maxItems`, it shows the first and the last ones, and an item "More items" in place
 * of the rest (Core's `collapseTrail`). Its items and separators register with it, so each knows
 * whether it shows without the breadcrumb reading its content; until they are on the page (and on
 * the server), the whole trail shows.
 */
import {
  blueprint,
  context,
  core,
  el,
  get,
  ifElse,
  none,
  prop,
  provided,
  registeredAt,
  registry,
  slot,
  use,
  when,
} from "../format";
import { lineClass, lineProp } from "./shared";

const strings = provided("strings", "breadcrumb");
const maxItems = get(context("Breadcrumb"), "maxItems");
const shows = core("trailShows", registry, registeredAt, maxItems);
/** The item in place of those left out, after the child it follows. */
const ellipsisAfter = when(core("trailEllipsisAfter", registry, registeredAt, maxItems), [
  use("BreadcrumbEllipsis"),
]);

export const breadcrumb = blueprint({
  name: "Breadcrumb",
  parts: {
    Breadcrumb: {
      childrenDescription: "BreadcrumbItem and separator parts forming the navigation trail.",
      tag: "nav",
      class: ["wui-breadcrumb"],
      props: {
        maxItems: {
          type: "number",
          optional: true,
          description: "At most how many items it shows; the rest are put in one item.",
        },
      },
      registry: true,
      provides: ["maxItems"],
      defaults: { "aria-label": get(strings, "label") },
      children: [el("ol", { class: ["wui-breadcrumb__list"], children: [slot()] })],
    },
    BreadcrumbItem: {
      childrenDescription: "Link or label for a location in the navigation trail.",
      description: "A page of the trail: a link to it, or, for the current page, its name.",
      forward: "item",
      props: {
        active: { type: "boolean", description: "Whether it is the current page." },
        ...lineProp,
      },
      registers: { with: "Breadcrumb", kind: "item" },
      render: [
        when(shows, [
          el("li", {
            ref: "item",
            class: ["wui-breadcrumb__item", lineClass],
            attrs: { "aria-current": ifElse(prop("active"), "page", none) },
            children: [slot()],
          }),
        ]),
        ellipsisAfter,
      ],
    },
    BreadcrumbSeparator: {
      childrenDescription:
        "Custom separator between breadcrumb items; a slash is used when omitted.",
      description: "What is drawn between two items: left out of the accessibility tree.",
      forward: "separator",
      registers: { with: "Breadcrumb", kind: "separator" },
      render: [
        when(shows, [
          el("span", {
            ref: "separator",
            class: ["wui-breadcrumb__separator"],
            attrs: { "aria-hidden": "true" },
            children: [slot({ fallback: ["/"] })],
          }),
        ]),
        ellipsisAfter,
      ],
    },
    BreadcrumbEllipsis: {
      description: "The item in place of those left out.",
      tag: "li",
      class: ["wui-breadcrumb__ellipsis"],
      defaults: { "aria-label": get(strings, "more") },
      children: [el("span", { attrs: { "aria-hidden": "true" }, children: ["…"] })],
    },
  },
});
