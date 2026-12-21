/*
 * A link. One that leads off the site (`isExternalHref`, or `external`) opens in a new tab and
 * draws an icon after its text, which adds nothing to its name.
 */
import { and, blueprint, core, el, fallback, ifElse, none, prop, slot, when } from "../format";

const external = fallback(prop("external"), core("isExternalHref", prop("href")));

export const link = blueprint({
  name: "Link",
  parts: {
    Link: {
      childrenDescription: "Visible text, icon or other content of the link.",
      tag: "a",
      // The consumer's own link element (a router's) can take its place: it keeps its own content.
      asChild: true,
      class: ["wui-link"],
      props: {
        href: { type: "string", optional: true, description: "Where it leads." },
        external: {
          type: "boolean",
          optional: true,
          description: "Whether it leads off the site. Default: told from `href`.",
        },
        underline: {
          type: { oneOf: ["always", "hover", "none"] },
          default: "always",
          description: "When its text is underlined.",
        },
        showExternalIcon: {
          type: "boolean",
          default: true,
          description: "Whether an external link draws its icon.",
        },
      },
      attrs: {
        href: prop("href"),
        "data-external": ifElse(external, "", none),
        "data-underline": prop("underline"),
        target: ifElse(external, "_blank", none),
        rel: ifElse(external, "noopener noreferrer", none),
      },
      children: [
        slot(),
        when(and(external, prop("showExternalIcon")), [
          el("span", {
            class: ["wui-link__external-icon"],
            attrs: { "aria-hidden": "true" },
            children: ["↗"],
          }),
        ]),
      ],
    },
  },
});
