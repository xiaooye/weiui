// Generated from packages/core/src/blueprint/components/kbd.ts by packages/vue/scripts/generate.ts: change the blueprint, not this file.
// @generated 91a1ad3202a6ccb6
import { formatShortcut, semanticPart } from "@weiui/core";
import { defineComponent, h, type SlotsType, type VNode } from "vue";
import { useWeiUI } from "../binding/provider";

/** A key, or a shortcut, as the keyboard shows it. */
export const Kbd = defineComponent({
  name: "WuiKbd",
  inheritAttrs: false,
  props: {
    /**
     * A shortcut to show, as `"mod+k"` or `"shift+?"`: `mod` is ⌘ on Apple platforms and Ctrl
     * elsewhere, decided on the client once hydrated. A reader hears every key by name. Without
     * it, the content is shown as it is.
     */
    shortcut: String,
  },
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  setup(props, { attrs, slots }) {
    const env = useWeiUI();
    return () => {
      return h(
        "kbd",
        { ...semanticPart("kbd", "root"), ...attrs, class: ["wui-kbd", attrs.class] },
        [
          props.shortcut !== undefined
            ? [
                h(
                  "span",
                  { "aria-hidden": "true" },
                  formatShortcut(props.shortcut, env.platform(), env.strings("kbd"), env.format())
                    ?.text,
                ),
                h(
                  "span",
                  { class: "wui-sr-only" },
                  formatShortcut(props.shortcut, env.platform(), env.strings("kbd"), env.format())
                    ?.label,
                ),
              ]
            : slots.default?.(),
        ],
      );
    };
  },
});
