// Generated from packages/core/src/blueprint/components/avatar-group.ts by packages/vue/scripts/generate.ts: change the blueprint, not this file.
// @generated a36406163e1a3dff
import { avatarStrings, formatFor, semanticPart } from "@weiui/core";
import { defineComponent, h, type SlotsType, type VNode } from "vue";
import { stringsOf, useConfig } from "../binding/config";
import { createContext } from "../binding/context";
import { createRegistry, type Registry } from "../binding/slots";

export const AvatarGroupRegistry = /* @__PURE__ */ createContext<Registry>("AvatarGroup registry");

export const AvatarGroupContext = /* @__PURE__ */ createContext<{ readonly max: number }>(
  "AvatarGroup",
);

export const AvatarGroup = /* @__PURE__ */ defineComponent({
  name: "WuiAvatarGroup",
  inheritAttrs: false,
  props: {
    /** At most how many it shows. */
    max: { type: Number, default: 3 },
  },
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  setup(props, { attrs, slots }) {
    const env = useConfig();
    AvatarGroupContext.provide(props);
    const registry = createRegistry();
    AvatarGroupRegistry.provide(registry);
    return () => {
      return h(
        "div",
        {
          ...semanticPart("avatar-group", "root"),
          ...attrs,
          class: ["wui-avatar-group", attrs.class],
        },
        [
          slots.default?.(),
          registry.kinds()?.length - props.max > 0
            ? h(
                "span",
                {
                  role: "img",
                  "aria-label": stringsOf(env, "avatar", avatarStrings)?.more(
                    registry.kinds()?.length - props.max,
                    formatFor(env().locale),
                  ),
                  class: ["wui-avatar", "wui-avatar--overflow"],
                },
                registry.kinds()?.length - props.max === undefined
                  ? undefined
                  : `+${registry.kinds()?.length - props.max}`,
              )
            : null,
        ],
      );
    };
  },
});
