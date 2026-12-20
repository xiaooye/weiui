// Generated from packages/core/src/blueprint/components/chip.ts by packages/vue/scripts/generate.ts: change the blueprint, not this file.
// @generated e79c9ab00728c64b
import { chipStrings, removeKeepingFocus, semanticPart, textContentOf } from "@weiui/core";
import {
  defineComponent,
  h,
  onMounted,
  onUpdated,
  type PropType,
  ref,
  type SlotsType,
  type VNode,
} from "vue";
import { stringsOf, useConfig } from "../binding/config";
import { useListens, withListener, without } from "../binding/part-props";

/** The classes of Chip's variants, by prop and value. */
const chipVariants = {
  color: {
    default: "",
    primary: "wui-chip--primary",
    success: "wui-chip--success",
    warning: "wui-chip--warning",
    destructive: "wui-chip--destructive",
  },
  size: { sm: "wui-chip--sm", md: "", lg: "wui-chip--lg" },
  variant: { filled: "", outlined: "wui-chip--outlined" },
} as const;

export const Chip = /* @__PURE__ */ defineComponent({
  name: "WuiChip",
  inheritAttrs: false,
  props: {
    /** Out of reach: no press and no remove button. */
    disabled: Boolean,
    /** @remarks Semantic color of the chip. */
    color: {
      type: String as PropType<"default" | "primary" | "success" | "warning" | "destructive">,
      default: undefined,
    },
    /** @remarks Chip height, padding and typography scale. */
    size: { type: String as PropType<"sm" | "md" | "lg">, default: undefined },
    /** @remarks Filled or outlined appearance of the chip. */
    variant: { type: String as PropType<"filled" | "outlined">, default: undefined },
  },
  emits: { remove: () => true },
  slots: Object as SlotsType<{ icon?: () => VNode[]; default?: () => VNode[] }>,
  setup(supplied, { attrs, emit, slots }) {
    const listens = useListens();
    const env = useConfig();
    const fallback = { color: "default", size: "md", variant: "filled" };
    const props = new Proxy(supplied, {
      get(target, key) {
        const value = Reflect.get(target, key);
        if (value !== undefined || !Object.hasOwn(fallback, key)) return value;
        const name = key as keyof typeof fallback;
        return env().defaults?.Chip?.[name] ?? fallback[name];
      },
    }) as typeof supplied & {
      [K in keyof typeof fallback]: Exclude<(typeof supplied)[K], undefined>;
    };
    const chip = ref<HTMLElement | null>(null);
    const root = ref<HTMLElement | null>(null);
    const label = ref<HTMLElement | null>(null);
    const localLabel = ref("");
    onMounted(() => {
      localLabel.value = textContentOf(label.value);
    });
    onUpdated(() => {
      localLabel.value = textContentOf(label.value);
    });
    return () => {
      return listens("click")
        ? h(
            "span",
            {
              ...semanticPart("chip", "root"),
              ...{ style: attrs.style },
              "aria-disabled": props.disabled ? "true" : undefined,
              "data-disabled": props.disabled ? "" : undefined,
              ref: chip,
              class: [
                "wui-chip",
                props.disabled && "wui-chip--disabled",
                "wui-chip--clickable",
                chipVariants.color[props.color],
                chipVariants.size[props.size],
                chipVariants.variant[props.variant],
                attrs.class,
              ],
            },
            [
              h(
                "button",
                {
                  ...without(attrs, ["class", "style"]),
                  type: "button",
                  disabled: props.disabled,
                  ref: root,
                  class: "wui-chip__action",
                },
                [
                  slots.icon !== undefined
                    ? h("span", { "aria-hidden": "true", class: "wui-chip__icon" }, slots.icon?.())
                    : null,
                  h("span", { ref: label, class: "wui-chip__label" }, slots.default?.()),
                ],
              ),
              listens("remove") && !props.disabled
                ? h(
                    "button",
                    {
                      ...withListener(
                        {
                          type: "button",
                          "aria-label": stringsOf(env, "chip", chipStrings)?.remove(
                            localLabel.value,
                          ),
                        },
                        "onClick",
                        (event: Event) => {
                          if (event.defaultPrevented) return;
                          removeKeepingFocus(chip.value ?? root.value, () => emit("remove"));
                        },
                      ),
                      class: "wui-chip__remove",
                    },
                    "×",
                  )
                : null,
            ],
          )
        : h(
            "span",
            {
              ...semanticPart("chip", "root"),
              ...attrs,
              "aria-disabled": props.disabled ? "true" : undefined,
              "data-disabled": props.disabled ? "" : undefined,
              ref: root,
              class: [
                "wui-chip",
                props.disabled && "wui-chip--disabled",
                chipVariants.color[props.color],
                chipVariants.size[props.size],
                chipVariants.variant[props.variant],
                attrs.class,
              ],
            },
            [
              slots.icon !== undefined
                ? h("span", { "aria-hidden": "true", class: "wui-chip__icon" }, slots.icon?.())
                : null,
              h("span", { ref: label, class: "wui-chip__label" }, slots.default?.()),
              listens("remove") && !props.disabled
                ? h(
                    "button",
                    {
                      ...withListener(
                        {
                          type: "button",
                          "aria-label": stringsOf(env, "chip", chipStrings)?.remove(
                            localLabel.value,
                          ),
                        },
                        "onClick",
                        (event: Event) => {
                          if (event.defaultPrevented) return;
                          removeKeepingFocus(chip.value ?? root.value, () => emit("remove"));
                        },
                      ),
                      class: "wui-chip__remove",
                    },
                    "×",
                  )
                : null,
            ],
          );
    };
  },
});
