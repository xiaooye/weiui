// Generated from packages/core/src/blueprint/components/checkbox.ts by packages/vue/scripts/generate.ts: change the blueprint, not this file.
// @generated 80049c0375ba0168
import {
  type ChoiceController,
  createChoiceController,
  flagOf,
  messageOf,
  resetChoiceInput,
} from "@weiui/core";
import { defineComponent, h, type PropType, ref, type SlotsType, useId, type VNode } from "vue";
import { useConfig } from "../binding/config";
import { createContext } from "../binding/context";
import { diagnosed, ownerHeld } from "../binding/diagnostics";
import { useDomProperties, useFormReset } from "../binding/page";
import { partProps, without } from "../binding/part-props";
import { type BindingOf, bindController } from "../binding/use-core-controller";
import { FieldContext } from "../Field/Field";

export const CheckboxContext =
  /* @__PURE__ */ createContext<BindingOf<ChoiceController>>("Checkbox");

/** The classes of Checkbox's variants, by prop and value. */
const checkboxVariants = {
  size: { sm: "wui-checkbox--sm", md: "", lg: "wui-checkbox--lg" },
  color: {
    primary: "",
    success: "wui-checkbox--color-success",
    warning: "wui-checkbox--color-warning",
    destructive: "wui-checkbox--color-destructive",
  },
} as const;

export const Checkbox = /* @__PURE__ */ defineComponent({
  name: "WuiCheckbox",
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
    /** A checkbox's mixed state at first, while the controller holds it. */
    defaultIndeterminate: Boolean,
    /**
     * The owner's mixed state, for an owner that holds it. A toggle leaves the mixed state for
     * "checked", and reports that through `onCheckedChange`: clearing it is then the owner's to
     * do. A switch has no mixed state, and ignores this.
     */
    indeterminate: { type: Boolean, default: undefined },
    /** Without a say, its field's. */
    disabled: { type: Boolean, default: undefined },
    /** The visible label; the default slot can stand in for it. */
    label: String,
    /**
     * How it breaks: `anywhere` also inside a word that is too long for the line (an address, a
     * file name); `pre-wrap` keeps its own line breaks and spaces. Unset: between words.
     */
    wrap: { type: String as PropType<"anywhere" | "pre-wrap"> },
    /** Marks the checkbox invalid. Without it, its Field's error state, else its own `error`. */
    invalid: { type: Boolean, default: undefined },
    /**
     * Text under the label that describes the checkbox; the `description` slot can stand in for
     * it.
     */
    description: String,
    /**
     * Marks the checkbox invalid; a message is shown under the label and describes the checkbox.
     */
    error: { type: [Boolean, String] as PropType<boolean | string> },
    /** @remarks Size of the checkbox indicator. */
    size: { type: String as PropType<"sm" | "md" | "lg">, default: undefined },
    /** @remarks Semantic color of the checked indicator. */
    color: {
      type: String as PropType<"primary" | "success" | "warning" | "destructive">,
      default: undefined,
    },
  },
  emits: { "update:checked": (_value: boolean) => true },
  slots: Object as SlotsType<{
    default?: (scope: { checked: boolean; indeterminate: boolean }) => VNode[];
    description?: () => VNode[];
  }>,
  setup(supplied, { attrs, emit, slots }) {
    const env = useConfig();
    const fallback = { size: "md", color: "primary" };
    const props = new Proxy(supplied, {
      get(target, key) {
        const value = Reflect.get(target, key);
        if (value !== undefined || !Object.hasOwn(fallback, key)) return value;
        const name = key as keyof typeof fallback;
        return env().defaults?.Checkbox?.[name] ?? fallback[name];
      },
    }) as typeof supplied & {
      [K in keyof typeof fallback]: Exclude<(typeof supplied)[K], undefined>;
    };
    const generatedId = useId();
    const field = FieldContext.optional();
    const input = ref<HTMLElement | null>(null);
    ownerHeld("Checkbox", props, ["checked"]);
    const binding = bindController(() =>
      createChoiceController({
        id: () => props.id ?? generatedId,
        component: "checkbox",
        control: "input",
        checked: () => props.checked,
        defaultChecked: props.defaultChecked,
        onCheckedChange: (value) => emit("update:checked", value),
        defaultIndeterminate: props.defaultIndeterminate,
        indeterminate: () => props.indeterminate,
        disabled: () => props.disabled,
        invalid: () =>
          props.invalid ?? (field?.read() !== undefined ? undefined : flagOf(props.error)),
        field: () => field?.read(),
      }),
    );
    CheckboxContext.provide(binding);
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
            "wui-checkbox",
            checkboxVariants.size[props.size],
            checkboxVariants.color[props.color],
            attrs.class,
          ],
        },
        [
          h("div", { class: "wui-checkbox__row" }, [
            h("input", {
              ...partProps(
                controller.getInputProps({
                  description: slots.description !== undefined || props.description !== undefined,
                  error: messageOf(props.error) !== undefined,
                  describedBy: { before: attrs["aria-describedby"] as string | undefined },
                }),
                without(attrs, ["class", "style", "aria-describedby"]),
              ),
              ref: input,
              ...diagnosed({ label: "Checkbox", visible: "Checkbox" }),
              class: "wui-checkbox__input",
            }),
            slots.default !== undefined || props.label !== undefined
              ? h(
                  "label",
                  {
                    ...partProps(controller.getLabelProps()),
                    class: [
                      "wui-checkbox__label",
                      props.wrap === "anywhere" && "wui-wrap-anywhere",
                      props.wrap === "pre-wrap" && "wui-wrap-pre",
                    ],
                  },
                  slots.default?.({
                    checked: controller.isChecked(),
                    indeterminate: controller.isIndeterminate(),
                  }) ?? props.label,
                )
              : null,
          ]),
          slots.description !== undefined || props.description !== undefined
            ? h(
                "p",
                {
                  ...partProps(controller.getDescriptionProps()),
                  class: "wui-checkbox__description",
                },
                slots.description?.() ?? props.description,
              )
            : null,
          messageOf(props.error) !== undefined
            ? h(
                "p",
                { ...partProps(controller.getErrorProps()), class: "wui-checkbox__error" },
                messageOf(props.error),
              )
            : null,
        ],
      );
    };
  },
});
