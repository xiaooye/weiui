// Generated from packages/core/src/blueprint/components/link.ts by packages/vue/scripts/generate.ts: change the blueprint, not this file.
// @generated 9578b374c4558478
import { isExternalHref, semanticPart } from "@weiui/core";
import { defineComponent, h, type PropType, type SlotsType, type VNode } from "vue";
import { asChild } from "../binding/slots";

export const Link = defineComponent({
  name: "WuiLink",
  inheritAttrs: false,
  props: {
    /** Where it leads. */
    href: String,
    /** Whether it leads off the site. Default: told from `href`. */
    external: { type: Boolean, default: undefined },
    /** When its text is underlined. */
    underline: { type: String as PropType<"always" | "hover" | "none">, default: "always" },
    /** Whether an external link draws its icon. */
    showExternalIcon: { type: Boolean, default: true },
    /**
     * Render the single child element in place of this part's own element, with the part's props
     * merged onto it; what the part would render inside it is the child's own.
     */
    asChild: Boolean,
  },
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  setup(props, { attrs, slots }) {
    return () => {
      return props.asChild
        ? asChild(slots.default?.(), {
            ...semanticPart("link", "root"),
            ...attrs,
            href: props.href,
            "data-external": (props.external ?? isExternalHref(props.href)) ? "" : undefined,
            "data-underline": props.underline,
            target: (props.external ?? isExternalHref(props.href)) ? "_blank" : undefined,
            rel: (props.external ?? isExternalHref(props.href)) ? "noopener noreferrer" : undefined,
            class: ["wui-link", attrs.class],
          })
        : h(
            "a",
            {
              ...semanticPart("link", "root"),
              ...attrs,
              href: props.href,
              "data-external": (props.external ?? isExternalHref(props.href)) ? "" : undefined,
              "data-underline": props.underline,
              target: (props.external ?? isExternalHref(props.href)) ? "_blank" : undefined,
              rel:
                (props.external ?? isExternalHref(props.href)) ? "noopener noreferrer" : undefined,
              class: ["wui-link", attrs.class],
            },
            [
              slots.default?.(),
              (props.external ?? isExternalHref(props.href)) && props.showExternalIcon
                ? h("span", { "aria-hidden": "true", class: "wui-link__external-icon" }, "↗")
                : null,
            ],
          );
    };
  },
});
