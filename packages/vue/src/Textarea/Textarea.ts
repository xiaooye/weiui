// Generated from packages/core/src/blueprint/components/textarea.ts by packages/vue/scripts/generate.ts: change the blueprint, not this file.
// @generated 7c41d3cb63bd199b
import { createTextareaController, type TextareaController } from "@weiui/core";
import { defineComponent, h, type PropType, ref } from "vue";
import { useConfig } from "../binding/config";
import { createContext } from "../binding/context";
import { diagnosed, ownerHeld } from "../binding/diagnostics";
import { useDomProperties, useFormReset, useMeasure } from "../binding/page";
import { partProps, useListens, withListener, without } from "../binding/part-props";
import { type BindingOf, bindController } from "../binding/use-core-controller";
import { FieldContext } from "../Field/Field";

export const TextareaContext =
  /* @__PURE__ */ createContext<BindingOf<TextareaController>>("Textarea");

/** The classes of Textarea's variants, by prop and value. */
const textareaVariants = {
  size: { sm: "wui-input--sm", md: "", lg: "wui-input--lg" },
  variant: { field: "", bare: "wui-input--bare" },
} as const;

export const Textarea = /* @__PURE__ */ defineComponent({
  name: "WuiTextarea",
  inheritAttrs: false,
  props: {
    /**
     * The owner's value, while it holds one: shown as given, and changes are only reported.
     * `v-model`.
     */
    modelValue: String,
    /** The value at first, while it holds its own state. */
    defaultValue: String,
    maxLength: Number,
    /** The textarea grows with its content, between `minRows` and `maxRows`. */
    autosize: Boolean,
    minRows: { type: Number, default: 2 },
    maxRows: { type: Number, default: 10 },
    /** The textarea's own ID, when its owner gave one. */
    id: String,
    /** The owner's verdict on whether the textarea is invalid; without one, the field's. */
    invalid: { type: Boolean, default: undefined },
    /** The owner's say on whether the textarea is disabled; without one, the field's. */
    disabled: { type: Boolean, default: undefined },
    /** Shows a character count: the length against `maxLength`, when given. */
    showCount: Boolean,
    /** @remarks Padding and typography scale of the textarea. */
    size: { type: String as PropType<"sm" | "md" | "lg">, default: undefined },
    /**
     * @remarks `field` has a frame of its own. `bare` is the text alone, for a panel that is all
     * about it.
     */
    variant: { type: String as PropType<"field" | "bare">, default: undefined },
  },
  emits: {
    "update:modelValue": (_value: string) => true,
    enter: (_value: string) => true,
    escape: (_value: string) => true,
  },
  setup(supplied, { attrs, emit }) {
    const listens = useListens();
    const env = useConfig();
    const fallback = { size: "md", variant: "field" };
    const props = new Proxy(supplied, {
      get(target, key) {
        const value = Reflect.get(target, key);
        if (value !== undefined || !Object.hasOwn(fallback, key)) return value;
        const name = key as keyof typeof fallback;
        return env().defaults?.Textarea?.[name] ?? fallback[name];
      },
    }) as typeof supplied & {
      [K in keyof typeof fallback]: Exclude<(typeof supplied)[K], undefined>;
    };
    const field = FieldContext.optional();
    const textarea = ref<HTMLElement | null>(null);
    ownerHeld("Textarea", props, ["modelValue"]);
    const binding = bindController(() =>
      createTextareaController({
        value: () => props.modelValue,
        defaultValue: props.defaultValue,
        maxLength: () => props.maxLength,
        autosize: () => props.autosize,
        minRows: () => props.minRows,
        maxRows: () => props.maxRows,
        id: () => props.id,
        describedBy: () => attrs["aria-describedby"] as string | undefined,
        invalid: () => props.invalid,
        disabled: () => props.disabled,
        field: () => field?.read(),
        onEnter: listens("enter") ? (value: string) => emit("enter", value) : undefined,
        onEscape: listens("escape") ? (value: string) => emit("escape", value) : undefined,
        locale: () => env().locale,
        strings: () => env().strings?.textarea,
      }),
    );
    TextareaContext.provide(binding);
    useDomProperties(
      () => textarea.value,
      () => ({ defaultValue: props.defaultValue ?? "" }),
    );
    useFormReset(
      () => textarea.value,
      () => binding.read().setValue(props.defaultValue ?? ""),
    );
    useMeasure(() => textarea.value, "contentHeight", {
      into: (reading) => binding.controller.fit(reading),
      while: () => binding.read().isAutosize(),
      style: (measured) => ({
        height: measured.height === undefined ? undefined : `${measured.height}px`,
        "overflow-y": measured.overflowY,
      }),
    });
    return () => {
      const controller = binding.read();
      return props.showCount
        ? h(
            "div",
            {
              ...partProps(controller.getWrapperProps(), { style: attrs.style }),
              class: ["wui-textarea-wrapper", attrs.class],
            },
            [
              h("textarea", {
                ...partProps(
                  controller.getTextareaProps(),
                  withListener(
                    {
                      ...without(attrs, ["class", "style", "aria-describedby"]),
                      value: controller.getValue(),
                      maxlength: props.maxLength ?? attrs.maxlength,
                    },
                    "onInput",
                    (event: Event) => {
                      if (event.defaultPrevented) return;
                      emit("update:modelValue", (event.currentTarget as HTMLInputElement).value);
                    },
                  ),
                ),
                ref: textarea,
                ...diagnosed({ label: "Textarea", visible: "Textarea" }),
                class: [
                  "wui-input",
                  props.showCount && "wui-textarea--with-count",
                  textareaVariants.size[props.size],
                  textareaVariants.variant[props.variant],
                ],
              }),
              h(
                "span",
                { ...partProps(controller.getCountProps()), class: "wui-textarea__count" },
                controller.getCountText(),
              ),
            ],
          )
        : h("textarea", {
            ...partProps(
              controller.getTextareaProps(),
              withListener(
                {
                  ...without(attrs, ["aria-describedby"]),
                  value: controller.getValue(),
                  maxlength: props.maxLength ?? attrs.maxlength,
                },
                "onInput",
                (event: Event) => {
                  if (event.defaultPrevented) return;
                  emit("update:modelValue", (event.currentTarget as HTMLInputElement).value);
                },
              ),
            ),
            ref: textarea,
            ...diagnosed({ label: "Textarea", visible: "Textarea" }),
            class: [
              "wui-input",
              props.showCount && "wui-textarea--with-count",
              textareaVariants.size[props.size],
              textareaVariants.variant[props.variant],
              attrs.class,
            ],
          });
    };
  },
});
