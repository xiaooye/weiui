// Generated from packages/core/src/blueprint/components/switch.ts by packages/vue/scripts/generate.ts: change the blueprint, not this file.
// @generated 2baf9039b5d9f1fa
import { type ChoiceController, createChoiceController, resetChoiceInput } from "@weiui/core";
import { defineComponent, h, type PropType, ref, type SlotsType, useId, type VNode } from "vue";
import { useConfig } from "../binding/config";
import { createContext } from "../binding/context";
import { diagnosed, ownerHeld } from "../binding/diagnostics";
import { useDomProperties, useFormReset } from "../binding/page";
import { partProps, without } from "../binding/part-props";
import { type BindingOf, bindController } from "../binding/use-core-controller";
import { FieldContext } from "../Field/Field";

export const SwitchContext = /* @__PURE__ */ createContext<BindingOf<ChoiceController>>("Switch");

/** The classes of Switch's variants, by prop and value. */
const switchVariants = { size: { sm: "wui-switch--sm", md: "", lg: "wui-switch--lg" } } as const;

export const Switch = /* @__PURE__ */ defineComponent({
  name: "WuiSwitch",
  inheritAttrs: false,
  props: {
    /** The ID its parts' IDs are derived from. Generated when absent. */
    id: String,
    /**
     * The owner's checked, while it holds one: shown as given, and changes are only reported.
     * `v-model:checked`.
     */
    checked: { type: Boolean, default: undefined },
    /** The checked at first, while it holds its own state. */
    defaultChecked: Boolean,
    /** Without a say, its field's. */
    disabled: { type: Boolean, default: undefined },
    /**
     * Marks the control invalid (`aria-invalid`, `data-invalid`). Without a verdict, its field's.
     */
    invalid: { type: Boolean, default: undefined },
    /** The visible label; the default slot can stand in for it. */
    label: String,
    /**
     * How it breaks: `anywhere` also inside a word that is too long for the line (an address, a
     * file name); `pre-wrap` keeps its own line breaks and spaces. Unset: between words.
     */
    wrap: { type: String as PropType<"anywhere" | "pre-wrap"> },
    /** @remarks Size of the switch track and thumb. */
    size: { type: String as PropType<"sm" | "md" | "lg">, default: undefined },
  },
  emits: { "update:checked": (_value: boolean) => true },
  slots: Object as SlotsType<{
    onLabel?: () => VNode[];
    offLabel?: () => VNode[];
    default?: (scope: { checked: boolean }) => VNode[];
  }>,
  setup(supplied, { attrs, emit, slots }) {
    const env = useConfig();
    const fallback = { size: "md" };
    const props = new Proxy(supplied, {
      get(target, key) {
        const value = Reflect.get(target, key);
        if (value !== undefined || !Object.hasOwn(fallback, key)) return value;
        const name = key as keyof typeof fallback;
        return env().defaults?.Switch?.[name] ?? fallback[name];
      },
    }) as typeof supplied & {
      [K in keyof typeof fallback]: Exclude<(typeof supplied)[K], undefined>;
    };
    const generatedId = useId();
    const field = FieldContext.optional();
    const input = ref<HTMLElement | null>(null);
    ownerHeld("Switch", props, ["checked"]);
    const binding = bindController(() =>
      createChoiceController({
        id: () => props.id ?? generatedId,
        component: "switch",
        control: "input",
        checked: () => props.checked,
        defaultChecked: props.defaultChecked,
        onCheckedChange: (value) => emit("update:checked", value),
        disabled: () => props.disabled,
        invalid: () => props.invalid,
        field: () => field?.read(),
      }),
    );
    SwitchContext.provide(binding);
    useDomProperties(
      () => input.value,
      () => ({
        checked: binding.read().isChecked(),
        indeterminate: binding.read().isIndeterminate(),
        defaultChecked: props.defaultChecked,
      }),
    );
    useFormReset(
      () => input.value,
      () =>
        resetChoiceInput(
          binding.read().reset,
          binding.read().isChecked,
          binding.read().isIndeterminate,
          input.value,
        ),
    );
    return () => {
      const controller = binding.read();
      return h(
        "div",
        {
          ...partProps(controller.getRootProps(), { style: attrs.style }),
          class: [
            "wui-switch",
            (slots.onLabel !== undefined || slots.offLabel !== undefined) &&
              "wui-switch--with-track-labels",
            switchVariants.size[props.size],
            attrs.class,
          ],
        },
        [
          h("span", { class: "wui-switch__control" }, [
            h("input", {
              ...partProps(
                controller.getInputProps({
                  describedBy: { before: attrs["aria-describedby"] as string | undefined },
                }),
                without(attrs, ["class", "style", "aria-describedby"]),
              ),
              ref: input,
              ...diagnosed({ label: "Switch", visible: "Switch" }),
              class: "wui-switch__input",
            }),
            slots.onLabel !== undefined
              ? h(
                  "span",
                  {
                    "aria-hidden": "true",
                    class: ["wui-switch__track-label", "wui-switch__track-label--on"],
                  },
                  slots.onLabel?.(),
                )
              : null,
            slots.offLabel !== undefined
              ? h(
                  "span",
                  {
                    "aria-hidden": "true",
                    class: ["wui-switch__track-label", "wui-switch__track-label--off"],
                  },
                  slots.offLabel?.(),
                )
              : null,
          ]),
          slots.default !== undefined || props.label !== undefined
            ? h(
                "label",
                {
                  ...partProps(controller.getLabelProps()),
                  class: [
                    "wui-switch__label",
                    props.wrap === "anywhere" && "wui-wrap-anywhere",
                    props.wrap === "pre-wrap" && "wui-wrap-pre",
                  ],
                },
                slots.default?.({ checked: controller.isChecked() }) ?? props.label,
              )
            : null,
        ],
      );
    };
  },
});
