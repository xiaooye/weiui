// Generated from packages/core/src/blueprint/components/kbd.ts by packages/vue/scripts/generate.ts: change the blueprint, not this file.
// @generated a4289d1b790ad007
import { formatFor, formatShortcut, kbdStrings, semanticPart } from "@weiui/core";
import { defineComponent, h, type SlotsType, type VNode } from "vue";
import { stringsOf, useConfig, usePlatform } from "../binding/config";

/** A key, or a shortcut, as the keyboard shows it. */
export const Kbd = /* @__PURE__ */ defineComponent({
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
    const env = useConfig();
    const readPlatform = usePlatform();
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
                  formatShortcut(
                    props.shortcut,
                    readPlatform(),
                    stringsOf(env, "kbd", kbdStrings),
                    formatFor(env().locale),
                  )?.text,
                ),
                h(
                  "span",
                  { class: "wui-sr-only" },
                  formatShortcut(
                    props.shortcut,
                    readPlatform(),
                    stringsOf(env, "kbd", kbdStrings),
                    formatFor(env().locale),
                  )?.label,
                ),
              ]
            : slots.default?.(),
        ],
      );
    };
  },
});
