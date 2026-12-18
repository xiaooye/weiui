// Generated from packages/core/src/blueprint/components/avatar-group.ts by packages/vue/scripts/generate.ts: change the blueprint, not this file.
// @generated 63edab9f45d721f7
import { semanticPart } from "@weiui/core";
import { defineComponent, h, type SlotsType, type VNode } from "vue";
import { createContext } from "../binding/context";
import { useWeiUI } from "../binding/provider";
import { createRegistry, type Registry } from "../binding/slots";

export const AvatarGroupRegistry = createContext<Registry>("AvatarGroup registry");

export const AvatarGroupContext = createContext<{ readonly max: number }>("AvatarGroup");

export const AvatarGroup = defineComponent({
  name: "WuiAvatarGroup",
  inheritAttrs: false,
  props: {
    /** At most how many it shows. */
    max: { type: Number, default: 3 },
  },
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  setup(props, { attrs, slots }) {
    const env = useWeiUI();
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
                  "aria-label": env
                    .strings("avatar")
                    ?.more(registry.kinds()?.length - props.max, env.format()),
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
