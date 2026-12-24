// Generated from packages/core/src/blueprint/components/multi-select.ts by packages/vue/scripts/generate.ts: change the blueprint, not this file.
// @generated 57f54369d7451101
import {
  announceFormValue,
  createMultiSelectController,
  fieldValidityProps,
  formFieldInvalid,
  type MultiSelectController,
  type MultiSelectOption,
  multiSelectStrings,
  sayInRegion,
  showOverlay,
} from "@weiui/core";
import { defineComponent, Fragment, h, type PropType, type Ref, ref, useId } from "vue";
import { stringsOf, useConfig } from "../binding/config";
import { createContext } from "../binding/context";
import { diagnosed, ownerHeld } from "../binding/diagnostics";
import { useFormReset, useOutsidePress, useOverlayLayer, useSync } from "../binding/page";
import { partProps, withListener, without } from "../binding/part-props";
import { type BindingOf, bindController } from "../binding/use-core-controller";
import { whileOn } from "../binding/when";
import { FieldContext } from "../Field/Field";
import { FormContext } from "../Form/Form";
import { Spinner } from "../Spinner/Spinner";

export const MultiSelectContext = /* @__PURE__ */ createContext<
  BindingOf<MultiSelectController> & {
    readonly container: Ref<HTMLElement | null>;
    readonly trigger: Ref<HTMLElement | null>;
    readonly label: () => string | undefined;
    readonly loading: () => boolean | undefined;
    readonly selectAll: () => boolean | undefined;
    readonly onInteractOutside: () => ((event: MouseEvent) => void) | undefined;
  }
>("MultiSelect");

export const MultiSelect = /* @__PURE__ */ defineComponent({
  name: "WuiMultiSelect",
  inheritAttrs: false,
  props: {
    /** The ID its parts' IDs are derived from. Generated when absent. */
    id: String,
    /** The control's label: the search field is named by it ("Search Frameworks"). */
    label: String,
    /**
     * The owner's value, while it holds one: shown as given, and changes are only reported.
     * `v-model`.
     */
    modelValue: { type: Array as PropType<readonly string[]> },
    /** The value at first, while it holds its own state. */
    defaultValue: { type: Array as PropType<readonly string[]> },
    /** How many values may be chosen at most. */
    max: Number,
    /** Search text that matches no item can be offered for creating, through `onCreate`. */
    creatable: Boolean,
    /** Called with the trimmed search text to create. */
    onCreate: { type: Function as PropType<(value: string) => void> },
    /** Disables the whole control: the trigger, the chosen values' remove buttons, every key. */
    disabled: Boolean,
    /**
     * While true, the list shows its loading status (`getLoadingProps`) in place of its items,
     * and the keys find no item to highlight.
     */
    loading: Boolean,
    /** Whether the arrow keys wrap from the last item to the first and back. */
    loop: { type: Boolean, default: false },
    /**
     * Lists the items group by group (each item's `group`, see `MultiSelectOption`), the groups
     * in the order they first appear, each under its heading (`getGroups`); the keys walk them in
     * that order.
     */
    grouped: { type: Boolean, default: false },
    /** The options to choose from; with `grouped`, each listed under its `group`'s heading. */
    options: { type: Array as PropType<readonly MultiSelectOption[]>, required: true },
    /** The name each value is submitted under with a form: a hidden input carries each. */
    name: String,
    /** The ID of the form the values are submitted with, when not the one it is in. */
    form: String,
    /** The form is invalid while no value is chosen. */
    required: Boolean,
    /** What the combobox reads while nothing is chosen. Default: the strings table's. */
    placeholder: String,
    /** Offers a first option that chooses every enabled option, or none once all are chosen. */
    selectAll: Boolean,
    /**
     * Called when a press lands outside the list and the multi-select control. Call
     * `event.preventDefault()` to keep it open.
     */
    onInteractOutside: { type: Function as PropType<(event: MouseEvent) => void> },
  },
  emits: { "update:modelValue": (_value: readonly string[]) => true },
  setup(props, { attrs, emit }) {
    const env = useConfig();
    const generatedId = useId();
    const field = FieldContext.optional();
    const form = FormContext.optional();
    const container = ref<HTMLElement | null>(null);
    const trigger = ref<HTMLElement | null>(null);
    const formAnchor = ref<HTMLElement | null>(null);
    ownerHeld("MultiSelect", props, ["modelValue"]);
    const binding = bindController(() =>
      createMultiSelectController({
        id: props.id ?? generatedId,
        label: () => props.label,
        items: () => props.options,
        value: () => props.modelValue,
        defaultValue: props.defaultValue,
        onValueChange: (value) => emit("update:modelValue", [...value]),
        max: () => props.max,
        creatable: () => props.creatable,
        get onCreate() {
          return props.onCreate;
        },
        disabled: () => props.disabled,
        loading: () => props.loading,
        loop: () => props.loop,
        grouped: () => props.grouped,
        closedContent: "unmounted",
        locale: () => env().locale,
        strings: () => env().strings?.multiSelect,
      }),
    );
    MultiSelectContext.provide({
      ...binding,
      container,
      trigger,
      label: () => props.label,
      loading: () => props.loading,
      selectAll: () => props.selectAll,
      onInteractOutside: () => props.onInteractOutside,
    });
    useFormReset(
      () => formAnchor.value,
      () => binding.read().syncValue(props.defaultValue ?? []),
    );
    useSync(
      () => binding.read().getValue(),
      () => announceFormValue(formAnchor.value),
    );
    return () => {
      const controller = binding.read();
      return h(
        "div",
        {
          ...partProps(
            controller.getRootProps(),
            without(attrs, ["aria-label", "aria-labelledby", "aria-describedby"]),
          ),
          ...diagnosed({ name: "MultiSelect", label: "MultiSelect", visible: "MultiSelect" }),
          class: ["wui-multi-select", attrs.class],
        },
        [
          h("div", { ref: container }, [
            h(
              "div",
              {
                ...partProps(
                  fieldValidityProps(
                    controller.getTriggerProps(),
                    field?.read(),
                    formFieldInvalid(form?.read(), props.name),
                    {
                      "aria-label": props.label ?? (attrs["aria-label"] as string | undefined),
                      "aria-labelledby": attrs["aria-labelledby"] as string | undefined,
                      "aria-describedby": attrs["aria-describedby"] as string | undefined,
                    },
                  ),
                ),
                ref: trigger,
                class: "wui-multi-select__trigger",
              },
              [
                !(controller.getValue().length === 0)
                  ? controller.getValue().map((chosen) =>
                      h(Fragment, { key: chosen }, [
                        h(
                          "span",
                          {
                            ...partProps(controller.getValueProps(chosen)),
                            class: "wui-multi-select__tag",
                          },
                          [
                            controller.labelOf(chosen),
                            h(
                              "button",
                              {
                                ...partProps(controller.getValueRemoveProps(chosen)),
                                class: "wui-multi-select__tag-remove",
                              },
                              "×",
                            ),
                          ],
                        ),
                      ]),
                    )
                  : h(
                      "span",
                      { class: "wui-multi-select__placeholder" },
                      props.placeholder ??
                        stringsOf(env, "multiSelect", multiSelectStrings).placeholder,
                    ),
              ],
            ),
            controller.isOpen() ? h(MultiSelectList, null) : null,
          ]),
          props.name !== undefined
            ? controller.getValue().map((entry) =>
                h(Fragment, { key: entry }, [
                  h("input", {
                    "data-wui-component": "multi-select",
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
            "data-wui-component": "multi-select",
            "data-part": "hiddenInput",
            "data-wui-name": props.name,
            "data-wui-control": controller.getTriggerProps()?.attributes?.id,
            "data-required": props.required ? "" : undefined,
            type: props.required ? "text" : "hidden",
            form: props.form,
            tabindex: "-1",
            "aria-hidden": "true",
            autocomplete: "off",
            required: props.required,
            disabled: props.disabled,
            value: controller.getValue(),
            ref: formAnchor,
            class: [props.required && "wui-sr-only"],
          }),
        ],
      );
    };
  },
});

/**
 * The open list, which the multi-select renders itself: its search field, then the listbox of
 * options.
 */
export const MultiSelectList = /* @__PURE__ */ defineComponent({
  name: "WuiMultiSelectList",
  inheritAttrs: false,
  setup(_props, { attrs }) {
    const env = useConfig();
    const root = MultiSelectContext.use("MultiSelectList");
    const dropdown = ref<HTMLElement | null>(null);
    const status = ref<HTMLElement | null>(null);
    useOutsidePress(
      () => [dropdown.value, root.container.value],
      root.controller,
      () => root.read().isOpen(),
      () => root.onInteractOutside(),
    );
    useOverlayLayer(
      () => root.read().isOpen(),
      () => dropdown.value,
      (element: HTMLElement) =>
        showOverlay(element, {
          anchor: root.trigger.value,
          offset: 4,
          matchWidth: true,
          onDismiss: () => root.read().close(),
        }),
    );
    whileOn(
      () => root.loading(),
      () => sayInRegion(status.value, stringsOf(env, "multiSelect", multiSelectStrings).loading),
    );
    return () => {
      const controller = root.read();
      return h(
        "div",
        {
          ...attrs,
          ref: dropdown,
          ...diagnosed({ overlay: ["MultiSelect"] }),
          class: ["wui-multi-select__dropdown", attrs.class],
        },
        [
          h("input", {
            ...partProps(
              controller.getInputProps(),
              withListener(
                {
                  placeholder: stringsOf(env, "multiSelect", multiSelectStrings).searchPlaceholder,
                },
                "onInput",
                (event: Event) => {
                  if (event.defaultPrevented) return;
                  controller.setInputValue((event.currentTarget as HTMLInputElement).value);
                },
              ),
            ),
            class: "wui-multi-select__search",
          }),
          root.loading()
            ? h("div", { class: "wui-multi-select__loading" }, [
                h("span", { "aria-hidden": "true" }, [
                  h(Spinner, { size: "sm", label: "" }),
                  stringsOf(env, "multiSelect", multiSelectStrings).loading,
                ]),
                h("span", {
                  ...partProps(controller.getLoadingProps()),
                  ref: status,
                  class: "wui-sr-only",
                }),
              ])
            : null,
          h(
            "div",
            {
              ...partProps(
                controller.getContentProps(),
                withListener({ "aria-label": root.label() }, "onMousedown", (event: Event) =>
                  event.preventDefault(),
                ),
              ),
            },
            [
              !root.loading()
                ? [
                    root.selectAll()
                      ? h(
                          "div",
                          {
                            ...partProps(controller.getSelectAllProps()),
                            class: ["wui-multi-select__option", "wui-multi-select__option--all"],
                          },
                          controller.getSelectAllText(),
                        )
                      : null,
                    controller.getGroups().map((group) =>
                      h(Fragment, { key: group?.label ?? "__ungrouped" }, [
                        group?.label
                          ? h(
                              "div",
                              {
                                ...partProps(controller.getGroupLabelProps()),
                                class: "wui-multi-select__group",
                              },
                              group?.label,
                            )
                          : null,
                        (group?.items ?? []).map((entry) =>
                          h(Fragment, { key: entry?.item?.value }, [
                            h(
                              "div",
                              {
                                ...partProps(controller.getItemProps(entry?.index)),
                                class: "wui-multi-select__option",
                              },
                              entry?.item?.label,
                            ),
                          ]),
                        ),
                      ]),
                    ),
                    controller.canCreate()
                      ? h(
                          "div",
                          {
                            ...partProps(controller.getCreateProps()),
                            class: ["wui-multi-select__option", "wui-multi-select__option--create"],
                          },
                          controller.getCreateText(),
                        )
                      : null,
                  ]
                : null,
            ],
          ),
        ],
      );
    };
  },
});
