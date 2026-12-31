// Generated from packages/core/src/blueprint/components/radio-group.ts by packages/vue/scripts/generate.ts: change the blueprint, not this file.
// @generated 113ac68e82237a46
import {
  announceFormValue,
  createRadioGroupController,
  fieldValidityProps,
  formFieldInvalid,
  type RadioGroupController,
  type RadioGroupOrientation,
  readDirection,
} from "@weiui/core";
import { defineComponent, h, type PropType, ref, type SlotsType, useId, type VNode } from "vue";
import { useConfig } from "../binding/config";
import { createContext } from "../binding/context";
import { diagnosed, ownerHeld, uniqueValue } from "../binding/diagnostics";
import { useDomProperties, useFormReset, useSync } from "../binding/page";
import { partProps, without } from "../binding/part-props";
import { type BindingOf, bindController } from "../binding/use-core-controller";
import { FieldContext } from "../Field/Field";
import { FormContext } from "../Form/Form";

export const RadioGroupContext = /* @__PURE__ */ createContext<
  BindingOf<RadioGroupController> & { readonly defaultValue: () => string | undefined }
>("RadioGroup");

/** The classes of RadioGroup's variants, by prop and value. */
const radioGroupVariants = {
  size: { sm: "wui-radio-group--sm", md: "", lg: "wui-radio-group--lg" },
} as const;

export const RadioGroup = /* @__PURE__ */ defineComponent({
  name: "WuiRadioGroup",
  inheritAttrs: false,
  props: {
    /** The ID its parts' IDs are derived from. Generated when absent. */
    id: String,
    /** The `name` every radio shares, for forms. The group's ID when absent. */
    name: String,
    /**
     * The owner's value, while it holds one: shown as given, and changes are only reported.
     * `v-model`.
     */
    modelValue: String,
    /** The value at first, while it holds its own state. */
    defaultValue: String,
    /** How the items are laid out. */
    orientation: { type: String as PropType<RadioGroupOrientation>, default: "horizontal" },
    /** Disables every item that does not set its own `disabled`. */
    disabled: Boolean,
    /** Marks the group required (`aria-required` on the radiogroup). */
    required: Boolean,
    /** Marks the group invalid (`aria-invalid` on the radiogroup, `data-invalid` on the items). */
    invalid: Boolean,
    /** @remarks Size of the radio indicators in the group. */
    size: { type: String as PropType<"sm" | "md" | "lg">, default: undefined },
  },
  emits: { "update:modelValue": (_value: string) => true },
  slots: Object as SlotsType<{ default?: (scope: { value: string }) => VNode[] }>,
  setup(supplied, { attrs, emit, slots }) {
    const env = useConfig();
    const fallback = { size: "md" };
    const props = new Proxy(supplied, {
      get(target, key) {
        const value = Reflect.get(target, key);
        if (value !== undefined || !Object.hasOwn(fallback, key)) return value;
        const name = key as keyof typeof fallback;
        return env().defaults?.RadioGroup?.[name] ?? fallback[name];
      },
    }) as typeof supplied & {
      [K in keyof typeof fallback]: Exclude<(typeof supplied)[K], undefined>;
    };
    const generatedId = useId();
    const field = FieldContext.optional();
    const form = FormContext.optional();
    const element = ref<HTMLElement | null>(null);
    const formAnchor = ref<HTMLElement | null>(null);
    ownerHeld("RadioGroup", props, ["modelValue"]);
    const binding = bindController(() =>
      createRadioGroupController({
        id: () => props.id ?? generatedId,
        name: () => props.name,
        value: () => props.modelValue,
        defaultValue: props.defaultValue,
        onValueChange: (value) => emit("update:modelValue", value),
        orientation: () => props.orientation,
        disabled: () => props.disabled,
        required: () => props.required,
        invalid: () => props.invalid,
        direction: readDirection,
      }),
    );
    RadioGroupContext.provide({ ...binding, defaultValue: () => props.defaultValue });
    useFormReset(
      () => element.value,
      () => binding.read().syncValue(props.defaultValue ?? ""),
    );
    useSync(
      () => props.modelValue ?? binding.state.value.value ?? "",
      () => announceFormValue(formAnchor.value),
    );
    return () => {
      const controller = binding.read();
      return h(
        "div",
        {
          ...partProps(
            fieldValidityProps(
              controller.getRootProps(),
              field?.read(),
              formFieldInvalid(form?.read(), props.name),
            ),
            attrs,
          ),
          ref: element,
          class: [
            "wui-radio-group",
            props.orientation === "vertical" && "wui-radio-group--vertical",
            radioGroupVariants.size[props.size],
            attrs.class,
          ],
        },
        [
          slots.default?.({ value: props.modelValue ?? binding.state.value.value }),
          h("input", {
            "data-wui-component": "radio-group",
            "data-part": "hiddenInput",
            "data-wui-name": props.name,
            "data-wui-control": controller.getRootProps()?.attributes?.id,
            type: "hidden",
            tabindex: "-1",
            "aria-hidden": "true",
            autocomplete: "off",
            disabled: props.disabled,
            value: props.modelValue ?? binding.state.value.value ?? "",
            ref: formAnchor,
          }),
        ],
      );
    };
  },
});

export const RadioGroupItem = /* @__PURE__ */ defineComponent({
  name: "WuiRadioGroupItem",
  inheritAttrs: false,
  props: {
    /** The value the group takes when it is chosen. */
    value: { type: String, required: true },
    /** The visible label; the default slot can stand in for it. */
    label: String,
    /**
     * How it breaks: `anywhere` also inside a word that is too long for the line (an address, a
     * file name); `pre-wrap` keeps its own line breaks and spaces. Unset: between words.
     */
    wrap: { type: String as PropType<"anywhere" | "pre-wrap"> },
    /**
     * Text under the label that describes the radio; the `description` slot can stand in for it.
     */
    description: String,
    /** Out of reach. While absent, the radio follows the group. */
    disabled: { type: Boolean, default: undefined },
  },
  slots: Object as SlotsType<{ default?: () => VNode[]; description?: () => VNode[] }>,
  setup(props, { attrs, slots }) {
    const root = RadioGroupContext.use("RadioGroupItem");
    uniqueValue(root, "RadioGroup", "RadioGroupItem", () => props.value);
    const radio = ref<HTMLElement | null>(null);
    useDomProperties(
      () => radio.value,
      () => ({ defaultChecked: root.defaultValue() === props.value }),
    );
    return () => {
      const controller = root.read();
      return h("div", { style: attrs.style, class: ["wui-radio", attrs.class] }, [
        h("div", { class: "wui-radio__row" }, [
          h("input", {
            ...partProps(
              controller.getItemProps(props.value, {
                id: attrs.id as string | undefined,
                disabled: props.disabled,
                description: slots.description !== undefined || props.description !== undefined,
                describedBy: attrs["aria-describedby"] as string | undefined,
              }),
              without(attrs, ["class", "style", "id", "aria-describedby"]),
            ),
            ref: radio,
            ...diagnosed({ label: "RadioGroupItem", visible: "RadioGroupItem" }),
            class: "wui-radio__input",
          }),
          slots.default !== undefined || props.label !== undefined
            ? h(
                "label",
                {
                  ...partProps(
                    controller.getLabelProps(props.value, {
                      id: attrs.id as string | undefined,
                      disabled: props.disabled,
                      description:
                        slots.description !== undefined || props.description !== undefined,
                      describedBy: attrs["aria-describedby"] as string | undefined,
                    }),
                  ),
                  class: [
                    "wui-radio__label",
                    props.wrap === "anywhere" && "wui-wrap-anywhere",
                    props.wrap === "pre-wrap" && "wui-wrap-pre",
                  ],
                },
                slots.default?.() ?? props.label,
              )
            : null,
        ]),
        slots.description !== undefined || props.description !== undefined
          ? h(
              "p",
              {
                ...partProps(
                  controller.getDescriptionProps(props.value, {
                    id: attrs.id as string | undefined,
                    disabled: props.disabled,
                    description: slots.description !== undefined || props.description !== undefined,
                    describedBy: attrs["aria-describedby"] as string | undefined,
                  }),
                ),
                class: "wui-radio__description",
              },
              slots.description?.() ?? props.description,
            )
          : null,
      ]);
    };
  },
});
