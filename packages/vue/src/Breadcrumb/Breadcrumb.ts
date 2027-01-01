// Generated from packages/core/src/blueprint/components/breadcrumb.ts by packages/vue/scripts/generate.ts: change the blueprint, not this file.
// @generated cb90d63b624546a1
import { breadcrumbStrings, semanticPart, trailEllipsisAfter, trailShows } from "@weiui/core";
import { defineComponent, h, type PropType, ref, type SlotsType, type VNode } from "vue";
import { stringsOf, useConfig } from "../binding/config";
import { createContext } from "../binding/context";
import { createRegistry, type Registry, useRegistration } from "../binding/slots";

export const BreadcrumbRegistry = /* @__PURE__ */ createContext<Registry>("Breadcrumb registry");

export const BreadcrumbContext = /* @__PURE__ */ createContext<{
  readonly maxItems: number | undefined;
}>("Breadcrumb");

export const Breadcrumb = /* @__PURE__ */ defineComponent({
  name: "WuiBreadcrumb",
  inheritAttrs: false,
  props: {
    /** At most how many items it shows; the rest are put in one item. */
    maxItems: Number,
  },
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  setup(props, { attrs, slots }) {
    const env = useConfig();
    BreadcrumbContext.provide(props);
    const registry = createRegistry();
    BreadcrumbRegistry.provide(registry);
    return () => {
      return h(
        "nav",
        {
          ...semanticPart("breadcrumb", "root"),
          "aria-label": stringsOf(env, "breadcrumb", breadcrumbStrings)?.label,
          ...attrs,
          class: ["wui-breadcrumb", attrs.class],
        },
        h("ol", { class: "wui-breadcrumb__list" }, slots.default?.()),
      );
    };
  },
});

/** A page of the trail: a link to it, or, for the current page, its name. */
export const BreadcrumbItem = /* @__PURE__ */ defineComponent({
  name: "WuiBreadcrumbItem",
  inheritAttrs: false,
  props: {
    /** Whether it is the current page. */
    active: Boolean,
    /** `1`: its label stays on one line, and ends in an ellipsis where there is no room for it. */
    lines: { type: Number as PropType<1> },
  },
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  setup(props, { attrs, slots }) {
    const breadcrumb = BreadcrumbContext.optional();
    const item = ref<HTMLElement | null>(null);
    const registration = useRegistration(BreadcrumbRegistry.optional(), "item");
    return () => {
      return [
        trailShows(registration.kinds(), registration.index(), breadcrumb?.maxItems)
          ? h(
              "li",
              {
                ...attrs,
                "aria-current": props.active ? "page" : undefined,
                ref: item,
                class: [
                  "wui-breadcrumb__item",
                  props.lines !== undefined && "wui-truncate",
                  attrs.class,
                ],
              },
              slots.default?.(),
            )
          : null,
        trailEllipsisAfter(registration.kinds(), registration.index(), breadcrumb?.maxItems)
          ? h(BreadcrumbEllipsis, null)
          : null,
      ];
    };
  },
});

/** What is drawn between two items: left out of the accessibility tree. */
export const BreadcrumbSeparator = /* @__PURE__ */ defineComponent({
  name: "WuiBreadcrumbSeparator",
  inheritAttrs: false,
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  setup(_props, { attrs, slots }) {
    const breadcrumb = BreadcrumbContext.optional();
    const separator = ref<HTMLElement | null>(null);
    const registration = useRegistration(BreadcrumbRegistry.optional(), "separator");
    return () => {
      return [
        trailShows(registration.kinds(), registration.index(), breadcrumb?.maxItems)
          ? h(
              "span",
              {
                ...attrs,
                "aria-hidden": "true",
                ref: separator,
                class: ["wui-breadcrumb__separator", attrs.class],
              },
              slots.default?.() ?? "/",
            )
          : null,
        trailEllipsisAfter(registration.kinds(), registration.index(), breadcrumb?.maxItems)
          ? h(BreadcrumbEllipsis, null)
          : null,
      ];
    };
  },
});

/** The item in place of those left out. */
export const BreadcrumbEllipsis = /* @__PURE__ */ defineComponent({
  name: "WuiBreadcrumbEllipsis",
  inheritAttrs: false,
  setup(_props, { attrs }) {
    const env = useConfig();
    return () => {
      return h(
        "li",
        {
          "aria-label": stringsOf(env, "breadcrumb", breadcrumbStrings)?.more,
          ...attrs,
          class: ["wui-breadcrumb__ellipsis", attrs.class],
        },
        h("span", { "aria-hidden": "true" }, "…"),
      );
    };
  },
});
