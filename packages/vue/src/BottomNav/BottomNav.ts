// Generated from packages/core/src/blueprint/components/bottom-nav.ts by packages/vue/scripts/generate.ts: change the blueprint, not this file.
// @generated fc6b361ad9b354dd
import { semanticPart } from "@weiui/core";
import { defineComponent, h, type PropType, ref, type SlotsType, type VNode } from "vue";
import { createContext } from "../binding/context";
import { withListener } from "../binding/part-props";
import { useWeiUI } from "../binding/provider";
import { asChild } from "../binding/slots";

export const BottomNavContext = createContext<{
  readonly value: string | undefined;
  readonly setValue: (next: string) => void;
}>("BottomNav");

export const BottomNav = defineComponent({
  name: "WuiBottomNav",
  inheritAttrs: false,
  props: {
    /** When the items show their labels. */
    showLabels: { type: String as PropType<"always" | "active" | "never">, default: "always" },
    /** The value of the current page's item. `v-model`. */
    modelValue: String,
    /** The value at first, while it holds its own state. */
    defaultValue: String,
    /**
     * Render the single child element in place of this part's own element, with the part's props
     * merged onto it; what the part would render inside it is the child's own.
     */
    asChild: Boolean,
  },
  emits: { "update:modelValue": (_value: string) => true },
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  setup(props, { attrs, emit, slots }) {
    const env = useWeiUI();
    const ownValue = ref(props.defaultValue);
    BottomNavContext.provide({
      get value() {
        return props.modelValue ?? ownValue.value;
      },
      setValue: (next: string) => {
        ownValue.value = next;
        emit("update:modelValue", next);
      },
    });
    return () => {
      return props.asChild
        ? asChild(slots.default?.(), {
            ...semanticPart("bottom-nav", "root"),
            ...{ "aria-label": env.strings("bottomNav")?.label, ...attrs },
            "data-show-labels": props.showLabels,
            class: ["wui-bottom-nav", attrs.class],
          })
        : h(
            "nav",
            {
              ...semanticPart("bottom-nav", "root"),
              ...{ "aria-label": env.strings("bottomNav")?.label, ...attrs },
              "data-show-labels": props.showLabels,
              class: ["wui-bottom-nav", attrs.class],
            },
            slots.default?.(),
          );
    };
  },
});

/** A page: a button named by its label, its icon and badge drawn only. */
export const BottomNavItem = defineComponent({
  name: "WuiBottomNavItem",
  inheritAttrs: false,
  props: {
    /** Its name. */
    label: { type: String, required: true },
    /** Which page it is. */
    value: String,
    /** Whether it is the current page. Default: whether its value is the nav's. */
    active: { type: Boolean, default: undefined },
  },
  slots: Object as SlotsType<{ icon?: () => VNode[]; badge?: () => VNode[] }>,
  setup(props, { attrs, slots }) {
    const bottomNav = BottomNavContext.optional();
    return () => {
      return h(
        "button",
        {
          ...withListener(
            {
              ...{ type: "button", ...attrs },
              "data-active":
                (props.active ?? (props.value !== undefined && bottomNav?.value === props.value))
                  ? ""
                  : undefined,
              "aria-current":
                (props.active ?? (props.value !== undefined && bottomNav?.value === props.value))
                  ? "page"
                  : undefined,
            },
            "onClick",
            (event: Event) => {
              if (event.defaultPrevented) return;
              props.value !== undefined ? bottomNav?.setValue(props.value) : undefined;
            },
          ),
          class: ["wui-bottom-nav__item", attrs.class],
        },
        [
          slots.icon !== undefined
            ? h("span", { class: "wui-bottom-nav__icon-wrapper" }, [
                h("span", { "aria-hidden": "true", class: "wui-bottom-nav__icon" }, slots.icon?.()),
                slots.badge !== undefined
                  ? h(
                      "span",
                      { "aria-hidden": "true", class: "wui-bottom-nav__badge" },
                      slots.badge?.(),
                    )
                  : null,
              ])
            : null,
          h(
            "span",
            {
              "data-active":
                (props.active ?? (props.value !== undefined && bottomNav?.value === props.value))
                  ? ""
                  : undefined,
              class: "wui-bottom-nav__label",
            },
            props.label,
          ),
        ],
      );
    };
  },
});
