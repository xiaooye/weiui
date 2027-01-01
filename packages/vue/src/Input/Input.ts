// Generated from packages/core/src/blueprint/components/input.ts by packages/vue/scripts/generate.ts: change the blueprint, not this file.
// @generated eec8c40a22a01eed
import { createInputController, type InputController, type InputPurpose } from "@weiui/core";
import { defineComponent, h, type PropType, ref, type SlotsType, type VNode } from "vue";
import { useConfig } from "../binding/config";
import { createContext } from "../binding/context";
import { diagnosed, ownerHeld } from "../binding/diagnostics";
import { glyph } from "../binding/glyphs";
import { clearInput, useDomProperties, useFormReset } from "../binding/page";
import { partProps, useListens, withListener, without } from "../binding/part-props";
import { type BindingOf, bindController } from "../binding/use-core-controller";
import { FieldContext } from "../Field/Field";

export const InputContext = /* @__PURE__ */ createContext<BindingOf<InputController>>("Input");

/** The classes of Input's variants, by prop and value. */
const inputVariants = {
  size: { sm: "wui-input--sm", md: "", lg: "wui-input--lg" },
  variant: { field: "", bare: "wui-input--bare" },
} as const;

export const Input = /* @__PURE__ */ defineComponent({
  name: "WuiInput",
  inheritAttrs: false,
  props: {
    /** The input's type. */
    type: String,
    /**
     * What the input is for, which sets its keyboard, Enter key and autofill defaults
     * (`INPUT_PURPOSES`): `"new-password"` for a password being chosen, `"one-time-code"`,
     * `"numeric"`…
     */
    purpose: { type: String as PropType<InputPurpose> },
    /**
     * The owner's value, while it holds one: shown as given, and changes are only reported.
     * `v-model`.
     */
    modelValue: String,
    /** The value at first, while it holds its own state. */
    defaultValue: String,
    maxLength: Number,
    /** Shows a clear button while the input has content. */
    clearable: Boolean,
    /** Shows a character count. */
    showCount: Boolean,
    /** A password input may show its text. */
    revealable: Boolean,
    /** The input's own ID, when its owner gave one. */
    id: String,
    /** The owner's verdict on whether the input is invalid; without one, the field's. */
    invalid: { type: Boolean, default: undefined },
    /** The owner's say on whether the input is disabled; without one, the field's. */
    disabled: { type: Boolean, default: undefined },
    readOnly: Boolean,
    /** @remarks Height, padding and typography scale of the input. */
    size: { type: String as PropType<"sm" | "md" | "lg">, default: undefined },
    /**
     * @remarks `bare` has no frame and no ground: the one field of a panel that is all about it.
     * It has no focus ring either: the panel around it is what shows that one is in it, as a
     * dialog that opens with it does.
     */
    variant: { type: String as PropType<"field" | "bare">, default: undefined },
  },
  emits: {
    "update:modelValue": (_value: string) => true,
    enter: (_value: string) => true,
    escape: (_value: string) => true,
  },
  slots: Object as SlotsType<{
    startAddon?: () => VNode[];
    prefix?: () => VNode[];
    suffix?: () => VNode[];
    endAddon?: () => VNode[];
  }>,
  setup(supplied, { attrs, emit, slots }) {
    const listens = useListens();
    const env = useConfig();
    const fallback = { size: "md", variant: "field" };
    const props = new Proxy(supplied, {
      get(target, key) {
        const value = Reflect.get(target, key);
        if (value !== undefined || !Object.hasOwn(fallback, key)) return value;
        const name = key as keyof typeof fallback;
        return env().defaults?.Input?.[name] ?? fallback[name];
      },
    }) as typeof supplied & {
      [K in keyof typeof fallback]: Exclude<(typeof supplied)[K], undefined>;
    };
    const field = FieldContext.optional();
    const input = ref<HTMLElement | null>(null);
    ownerHeld("Input", props, ["modelValue"]);
    const binding = bindController(() =>
      createInputController({
        type: () => props.type,
        purpose: () => props.purpose,
        value: () => props.modelValue,
        defaultValue: props.defaultValue,
        maxLength: () => props.maxLength,
        clearable: () => props.clearable,
        showCount: () => props.showCount,
        revealable: () => props.revealable,
        id: () => props.id,
        describedBy: () => attrs["aria-describedby"] as string | undefined,
        invalid: () => props.invalid,
        disabled: () => props.disabled,
        readOnly: () => props.readOnly,
        field: () => field?.read(),
        onClear: () => clearInput(input.value),
        onEnter: listens("enter") ? (value: string) => emit("enter", value) : undefined,
        onEscape: listens("escape") ? (value: string) => emit("escape", value) : undefined,
        locale: () => env().locale,
        strings: () => env().strings?.input,
      }),
    );
    InputContext.provide(binding);
    useDomProperties(
      () => input.value,
      () => ({ defaultValue: props.defaultValue ?? "" }),
    );
    useFormReset(
      () => input.value,
      () => binding.read().setValue(props.defaultValue ?? ""),
    );
    return () => {
      const controller = binding.read();
      return props.clearable ||
        props.showCount ||
        controller.hasRevealToggle() ||
        slots.startAddon !== undefined ||
        slots.prefix !== undefined ||
        slots.suffix !== undefined ||
        slots.endAddon !== undefined
        ? h(
            "div",
            {
              ...partProps(controller.getGroupProps(), { style: attrs.style }),
              class: [
                "wui-input-group",
                inputVariants.size[props.size],
                inputVariants.variant[props.variant],
                attrs.class,
              ],
            },
            [
              slots.startAddon !== undefined
                ? h("span", { class: "wui-input-group__addon" }, slots.startAddon?.())
                : null,
              slots.prefix !== undefined
                ? h("span", { class: "wui-input-group__prefix" }, slots.prefix?.())
                : null,
              h("input", {
                ...partProps(
                  controller.getInputProps(),
                  withListener(
                    {
                      ...without(attrs, ["class", "style", "aria-describedby"]),
                      value: controller.getValue(),
                      maxlength: props.maxLength ?? attrs.maxlength,
                      readonly: props.readOnly || attrs.readonly,
                    },
                    "onInput",
                    (event: Event) => {
                      if (event.defaultPrevented) return;
                      emit("update:modelValue", (event.currentTarget as HTMLInputElement).value);
                    },
                  ),
                ),
                ref: input,
                ...diagnosed({ label: "Input", visible: "Input" }),
                class: [
                  "wui-input",
                  controller.isDisabled() && "wui-input--disabled",
                  (props.clearable ||
                    props.showCount ||
                    controller.hasRevealToggle() ||
                    slots.startAddon !== undefined ||
                    slots.prefix !== undefined ||
                    slots.suffix !== undefined ||
                    slots.endAddon !== undefined) &&
                    "wui-input--with-addons",
                  inputVariants.size[props.size],
                  inputVariants.variant[props.variant],
                ],
              }),
              props.showCount
                ? h(
                    "span",
                    { ...partProps(controller.getCountProps()), class: "wui-input-group__count" },
                    controller.getCountText(),
                  )
                : null,
              controller.hasClearButton()
                ? h(
                    "button",
                    { ...partProps(controller.getClearProps()), class: "wui-input-group__clear" },
                    glyph("close"),
                  )
                : null,
              controller.hasRevealToggle()
                ? h(
                    "button",
                    { ...partProps(controller.getRevealProps()), class: "wui-input-group__reveal" },
                    [controller.isRevealed() ? glyph("eye-off") : glyph("eye")],
                  )
                : null,
              slots.suffix !== undefined
                ? h("span", { class: "wui-input-group__suffix" }, slots.suffix?.())
                : null,
              slots.endAddon !== undefined
                ? h("span", { class: "wui-input-group__addon" }, slots.endAddon?.())
                : null,
            ],
          )
        : h("input", {
            ...partProps(
              controller.getInputProps(),
              withListener(
                {
                  ...without(attrs, ["aria-describedby"]),
                  value: controller.getValue(),
                  maxlength: props.maxLength ?? attrs.maxlength,
                  readonly: props.readOnly || attrs.readonly,
                },
                "onInput",
                (event: Event) => {
                  if (event.defaultPrevented) return;
                  emit("update:modelValue", (event.currentTarget as HTMLInputElement).value);
                },
              ),
            ),
            ref: input,
            ...diagnosed({ label: "Input", visible: "Input" }),
            class: [
              "wui-input",
              controller.isDisabled() && "wui-input--disabled",
              (props.clearable ||
                props.showCount ||
                controller.hasRevealToggle() ||
                slots.startAddon !== undefined ||
                slots.prefix !== undefined ||
                slots.suffix !== undefined ||
                slots.endAddon !== undefined) &&
                "wui-input--with-addons",
              inputVariants.size[props.size],
              inputVariants.variant[props.variant],
              attrs.class,
            ],
          });
    };
  },
});
