// Generated from packages/core/src/blueprint/components/toggle-group.ts by packages/vue/scripts/generate.ts: change the blueprint, not this file.
// @generated 78eaf0ba880ab3a1
import {
  announceFormValue,
  createToggleGroupController,
  fieldValidityProps,
  formFieldInvalid,
  readDirection,
  type ToggleGroupController,
  type ToggleGroupOrientation,
  type ToggleGroupType,
  type ToggleGroupValue,
} from "@weiui/core";
import {
  defineComponent,
  Fragment,
  h,
  type PropType,
  ref,
  type SlotsType,
  useId,
  type VNode,
} from "vue";
import { asChild } from "../binding/as-child";
import { useConfig } from "../binding/config";
import { createContext } from "../binding/context";
import { diagnosed, ownerHeld, uniqueValue } from "../binding/diagnostics";
import { useFormReset, useSync } from "../binding/page";
import { partProps } from "../binding/part-props";
import { createItemIndex } from "../binding/slots";
import { type BindingOf, bindController } from "../binding/use-core-controller";
import { FieldContext } from "../Field/Field";
import { FormContext } from "../Form/Form";

export const ToggleGroupContext =
  /* @__PURE__ */ createContext<BindingOf<ToggleGroupController>>("ToggleGroup");

/** The classes of ToggleGroup's variants, by prop and value. */
const toggleGroupVariants = {
  variant: { segmented: "", plain: "wui-toggle-group--plain" },
  size: { sm: "wui-toggle-group--sm", md: "", lg: "wui-toggle-group--lg" },
} as const;

/** What each ToggleGroupItem declares, as ToggleGroup hands it to Core. */
interface ToggleGroupItemFields {
  readonly value: string;
}

/** An item's place among ToggleGroup's items, and the props they declare. */
const ToggleGroupItems = createItemIndex("ToggleGroup");

export const ToggleGroup = /* @__PURE__ */ defineComponent({
  name: "WuiToggleGroup",
  inheritAttrs: false,
  props: {
    /** The ID its parts' IDs are derived from. Generated when absent. */
    id: String,
    /** How many items may be pressed at once. */
    type: { type: String as PropType<ToggleGroupType>, default: "single" },
    /**
     * The owner's value, while it holds one: shown as given, and changes are only reported.
     * `v-model`.
     */
    modelValue: { type: [Array, String] as PropType<ToggleGroupValue> },
    /** The value at first: one value or a list, either mode. */
    defaultValue: { type: [Array, String] as PropType<ToggleGroupValue> },
    /**
     * Whether the last pressed item can be let go of. When not, one stays pressed once one is:
     * pressing it again changes nothing. (`required` is another matter: its form's check.)
     */
    deselectable: { type: Boolean, default: true },
    /** Disables every item, and every toggle. */
    disabled: Boolean,
    /** Which arrow keys walk the items. */
    orientation: { type: String as PropType<ToggleGroupOrientation>, default: "horizontal" },
    /** The group's accessible name. */
    label: String,
    /** The name each value is submitted under with a form: a hidden input carries each. */
    name: String,
    /** The ID of the form the values are submitted with, when not the one it is in. */
    form: String,
    /** The form is invalid while no value is chosen. */
    required: Boolean,
    /**
     * @remarks `segmented`: buttons in a tray, a pressed one raised. `plain`: buttons on their
     * own, a pressed one lightly tinted.
     */
    variant: { type: String as PropType<"segmented" | "plain">, default: undefined },
    /** @remarks Size of the toggle buttons in the group. */
    size: { type: String as PropType<"sm" | "md" | "lg">, default: undefined },
    /** @remarks All of the width it is given, which the buttons share. */
    fullWidth: { type: Boolean, default: undefined },
  },
  emits: { "update:modelValue": (_value: ToggleGroupValue) => true },
  slots: Object as SlotsType<{ default?: (scope: { value: ToggleGroupValue }) => VNode[] }>,
  setup(supplied, { attrs, emit, slots }) {
    const env = useConfig();
    const fallback = { variant: "segmented", size: "md", fullWidth: false };
    const props = new Proxy(supplied, {
      get(target, key) {
        const value = Reflect.get(target, key);
        if (value !== undefined || !Object.hasOwn(fallback, key)) return value;
        const name = key as keyof typeof fallback;
        return env().defaults?.ToggleGroup?.[name] ?? fallback[name];
      },
    }) as typeof supplied & {
      [K in keyof typeof fallback]: Exclude<(typeof supplied)[K], undefined>;
    };
    const generatedId = useId();
    const field = FieldContext.optional();
    const form = FormContext.optional();
    let toggleGroupItemFields: ToggleGroupItemFields[] = [];
    const formAnchor = ref<HTMLElement | null>(null);
    ownerHeld("ToggleGroup", props, ["modelValue"]);
    const binding = bindController(() =>
      createToggleGroupController({
        id: props.id ?? generatedId,
        type: () => props.type,
        value: () => props.modelValue,
        defaultValue: props.defaultValue,
        onValueChange: (value) =>
          emit("update:modelValue", Array.isArray(value) ? [...value] : value),
        deselectable: () => props.deselectable,
        disabled: () => props.disabled,
        orientation: () => props.orientation,
        label: () => props.label,
        firstItem: () => toggleGroupItemFields?.[0]?.value,
        direction: readDirection,
      }),
    );
    ToggleGroupContext.provide(binding);
    useFormReset(
      () => formAnchor.value,
      () => binding.read().syncValue(props.defaultValue ?? []),
    );
    useSync(
      () => binding.read().getPressed(),
      () => announceFormValue(formAnchor.value),
    );
    return () => {
      const controller = binding.read();
      const { nodes, fields } = ToggleGroupItems.number<ToggleGroupItemFields>(
        slots.default?.({
          value:
            props.modelValue ??
            (Array.isArray(controller.getValue())
              ? [...controller.getValue()]
              : controller.getValue()),
        }),
        [ToggleGroupItem],
        ["value"],
      );
      toggleGroupItemFields = fields;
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
          class: [
            "wui-toggle-group",
            props.orientation === "vertical" && "wui-toggle-group--vertical",
            toggleGroupVariants.variant[props.variant],
            toggleGroupVariants.size[props.size],
            props.fullWidth && "wui-toggle-group--full-width",
            attrs.class,
          ],
        },
        [
          nodes,
          props.name !== undefined
            ? controller.getPressed().map((entry) =>
                h(Fragment, { key: entry }, [
                  h("input", {
                    "data-wui-component": "toggle-group",
                    "data-part": "hiddenInput",
                    type: "hidden",
                    name: props.name,
                    form: props.form,
                    value: entry,
                    disabled: props.disabled,
                    "data-required": props.required ? "" : undefined,
                    "aria-hidden": "true",
                  }),
                ]),
              )
            : null,
          h("input", {
            "data-wui-component": "toggle-group",
            "data-part": "hiddenInput",
            "data-wui-name": props.name,
            "data-wui-control": controller.getRootProps()?.attributes?.id,
            "data-required": props.required ? "" : undefined,
            type: props.required ? "text" : "hidden",
            form: props.form,
            tabindex: "-1",
            "aria-hidden": "true",
            autocomplete: "off",
            required: props.required,
            disabled: props.disabled,
            value: controller.getPressed(),
            ref: formAnchor,
            class: [props.required && "wui-sr-only"],
          }),
        ],
      );
    };
  },
});

export const ToggleGroupItem = /* @__PURE__ */ defineComponent({
  name: "WuiToggleGroupItem",
  inheritAttrs: false,
  props: {
    /** The value it stands for in the group. */
    value: { type: String, required: true },
    /** Out of reach, whatever the group says. */
    disabled: Boolean,
    /**
     * Render the single child element in place of this part's own element, with the part's props
     * merged onto it; what the part would render inside it is the child's own.
     */
    asChild: Boolean,
  },
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  setup(props, { attrs, slots }) {
    const root = ToggleGroupContext.use("ToggleGroupItem");
    uniqueValue(root, "ToggleGroup", "ToggleGroupItem", () => props.value);
    return () => {
      const controller = root.read();
      return ((ownProps) =>
        props.asChild
          ? asChild(slots.default?.(), ownProps)
          : h("button", ownProps, slots.default?.()))({
        ...partProps(controller.getItemProps(props.value, props.disabled), attrs),
        ...diagnosed({ name: "ToggleGroupItem", visible: "ToggleGroupItem" }, props.asChild),
        class: ["wui-toggle-group__item", attrs.class],
      });
    };
  },
});
