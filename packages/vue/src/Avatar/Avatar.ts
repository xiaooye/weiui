// Generated from packages/core/src/blueprint/components/avatar.ts by packages/vue/scripts/generate.ts: change the blueprint, not this file.
// @generated f85e9769154c04f9
import { initialsOf, nameColorOf, semanticPart } from "@weiui/core";
import { defineComponent, h, type PropType, ref, type SlotsType, type VNode } from "vue";
import { AvatarGroupContext, AvatarGroupRegistry } from "../AvatarGroup/AvatarGroup";
import { withListener } from "../binding/part-props";
import { asChild, useRegistration } from "../binding/slots";

/** The classes of Avatar's variants, by prop and value. */
const avatarVariants = {
  size: { sm: "wui-avatar--sm", md: "", lg: "wui-avatar--lg", xl: "wui-avatar--xl" },
} as const;

export const Avatar = defineComponent({
  name: "WuiAvatar",
  inheritAttrs: false,
  props: {
    /** Whose it is: their initials stand in for a picture. */
    name: String,
    /** Whether its background is the color of its name. Default: when it has a name. */
    colorFromName: { type: Boolean, default: undefined },
    /** The picture. */
    src: String,
    /** What the picture shows. Default: the name. */
    alt: String,
    size: { type: String as PropType<"sm" | "md" | "lg" | "xl">, default: "md" },
  },
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  setup(props, { attrs, slots }) {
    const avatarGroup = AvatarGroupContext.optional();
    const avatar = ref<HTMLElement | null>(null);
    const localFailed = ref(false);
    const registration = useRegistration(AvatarGroupRegistry.optional(), "item");
    return () => {
      if (!(!(avatarGroup !== undefined) || registration.index() < (avatarGroup?.max ?? 0)))
        return null;
      return h(
        "span",
        {
          ...semanticPart("avatar", "root"),
          ...attrs,
          ref: avatar,
          class: [
            "wui-avatar",
            props.name !== undefined &&
              (props.colorFromName ?? true) &&
              nameColorOf(props.name ?? "") === "primary" &&
              "wui-avatar--primary",
            props.name !== undefined &&
              (props.colorFromName ?? true) &&
              nameColorOf(props.name ?? "") === "success" &&
              "wui-avatar--success",
            props.name !== undefined &&
              (props.colorFromName ?? true) &&
              nameColorOf(props.name ?? "") === "warning" &&
              "wui-avatar--warning",
            props.name !== undefined &&
              (props.colorFromName ?? true) &&
              nameColorOf(props.name ?? "") === "destructive" &&
              "wui-avatar--destructive",
            avatarVariants.size[props.size],
            attrs.class,
          ],
        },
        [
          props.src !== undefined && !localFailed.value
            ? h("img", {
                ...withListener(
                  { src: props.src, alt: props.alt ?? props.name ?? "" },
                  "onError",
                  (event: Event) => {
                    if (event.defaultPrevented) return;
                    localFailed.value = true;
                  },
                ),
                class: "wui-avatar__image",
              })
            : (slots.default?.() ?? [
                props.name !== undefined
                  ? h("span", { class: "wui-avatar__fallback" }, initialsOf(props.name))
                  : null,
              ]),
        ],
      );
    };
  },
});

/** Its picture, written out. */
export const AvatarImage = defineComponent({
  name: "WuiAvatarImage",
  inheritAttrs: false,
  setup(_props, { attrs }) {
    return () => {
      return h("img", { alt: "", ...attrs, class: ["wui-avatar__image", attrs.class] });
    };
  },
});

/** What stands in for its picture, written out. */
export const AvatarFallback = defineComponent({
  name: "WuiAvatarFallback",
  inheritAttrs: false,
  props: {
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
        ? asChild(slots.default?.(), { ...attrs, class: ["wui-avatar__fallback", attrs.class] })
        : h("span", { ...attrs, class: ["wui-avatar__fallback", attrs.class] }, slots.default?.());
    };
  },
});
