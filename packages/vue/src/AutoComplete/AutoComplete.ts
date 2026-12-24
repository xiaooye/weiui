// Generated from packages/core/src/blueprint/components/autocomplete.ts by packages/vue/scripts/generate.ts: change the blueprint, not this file.
// @generated 9a74e08d5b559383
import {
  type AutocompleteController,
  announceFormValue,
  type CollectionItem,
  comboboxStrings,
  createAutocompleteController,
  fieldValidityProps,
  formFieldInvalid,
  type ListboxFilter,
  labelOf,
  sayInRegion,
  showOverlay,
} from "@weiui/core";
import {
  defineComponent,
  Fragment,
  h,
  type PropType,
  type Ref,
  ref,
  type SlotsType,
  useId,
  type VNode,
} from "vue";
import { asChild } from "../binding/as-child";
import { stringsOf, useConfig } from "../binding/config";
import { createContext } from "../binding/context";
import { diagnosed, ownerHeld } from "../binding/diagnostics";
import { glyph } from "../binding/glyphs";
import {
  focusAfterRender,
  useFormReset,
  useOutsidePress,
  useOverlayLayer,
  useSync,
} from "../binding/page";
import { partProps, withListener, without } from "../binding/part-props";
import { type BindingOf, bindController } from "../binding/use-core-controller";
import { whileOn } from "../binding/when";
import { FieldContext } from "../Field/Field";
import { FormContext } from "../Form/Form";

export const AutoCompleteContext = /* @__PURE__ */ createContext<
  BindingOf<AutocompleteController> & {
    readonly input: Ref<HTMLElement | null>;
    readonly wrapper: Ref<HTMLElement | null>;
    readonly onInteractOutside: () => ((event: MouseEvent) => void) | undefined;
  }
>("AutoComplete");

export const AutoComplete = /* @__PURE__ */ defineComponent({
  name: "WuiAutoComplete",
  inheritAttrs: false,
  props: {
    /**
     * The owner's inputValue, while it holds one: shown as given, and changes are only reported.
     * `v-model:inputValue`.
     */
    inputValue: String,
    /** The text at first. While absent, the label of the item chosen at first, if any. */
    defaultInputValue: String,
    /**
     * The filter that narrows the items to those the text asks for, read each time it is needed
     * (`labelContains` is the usual one). While there is none, every item is shown.
     */
    filter: { type: Function as PropType<ListboxFilter> },
    /** Open as the input takes focus. */
    openOnFocus: { type: Boolean, default: true },
    /**
     * As the text changes, highlight the first item it leaves, so that Enter takes the best
     * match. While the list is empty, its first place stays highlighted for the items still to
     * come. Without it, typing leaves nothing highlighted.
     */
    autoHighlight: { type: Boolean, default: true },
    /** Enter, with no item highlighted, takes the text itself as the value. */
    allowCustomValue: { type: Boolean, default: false },
    /** Disables the whole control: the input, and every key and press. */
    disabled: Boolean,
    /**
     * While true, the list shows its loading status (`getLoadingProps`) in place of its items,
     * and the keys find no item to highlight.
     */
    loading: Boolean,
    /** The ID its parts' IDs are derived from. Generated when absent. */
    id: String,
    /**
     * The owner's value, while it holds one: shown as given, and changes are only reported.
     * `v-model`.
     */
    modelValue: String,
    /** The value at first, while it holds its own state. */
    defaultValue: String,
    /**
     * The owner's open, while it holds one: shown as given, and changes are only reported.
     * `v-model:open`.
     */
    open: { type: Boolean, default: undefined },
    /** Whether the arrow keys wrap from the last item to the first and back. */
    loop: { type: Boolean, default: false },
    /** The options the list offers, as far as the text leaves them. */
    options: { type: Array as PropType<readonly CollectionItem[]>, required: true },
    /** What the list says when the text leaves no option. Default: the strings table's. */
    emptyText: String,
    /** The name the value is submitted under with a form: a hidden input carries it. */
    name: String,
    /** The form is invalid while no value is chosen. */
    required: Boolean,
    /** The ID of the form the value is submitted with, when not the one it is in. */
    form: String,
    /** Names the field (its `aria-label`). */
    label: String,
    /** What the empty field reads. */
    placeholder: String,
    /** Offers a button that empties the field while it holds text. */
    clearable: Boolean,
    /**
     * Called when a press lands outside both the list and its field (including the clear button).
     * Call `event.preventDefault()` to keep it open.
     */
    onInteractOutside: { type: Function as PropType<(event: MouseEvent) => void> },
  },
  emits: {
    "update:inputValue": (_value: string) => true,
    "update:modelValue": (_value: string) => true,
    "update:open": (_value: boolean) => true,
  },
  slots: Object as SlotsType<{
    option?: (scope: {
      option: NonNullable<readonly CollectionItem[]> extends readonly (infer Each)[]
        ? Each
        : unknown;
    }) => VNode[];
    emptyState?: () => VNode[];
  }>,
  setup(props, { attrs, emit, slots }) {
    const env = useConfig();
    const generatedId = useId();
    const field = FieldContext.optional();
    const form = FormContext.optional();
    const input = ref<HTMLElement | null>(null);
    const wrapper = ref<HTMLElement | null>(null);
    const status = ref<HTMLElement | null>(null);
    const formAnchor = ref<HTMLElement | null>(null);
    ownerHeld("AutoComplete", props, ["modelValue", "open"]);
    const binding = bindController(() =>
      createAutocompleteController({
        inputValue: () => props.inputValue,
        defaultInputValue: props.defaultInputValue,
        onInputValueChange: (value) => emit("update:inputValue", value),
        items: () => props.options,
        filter: () => props.filter,
        openOnFocus: () => props.openOnFocus,
        autoHighlight: () => props.autoHighlight,
        allowCustomValue: () => props.allowCustomValue,
        disabled: () => props.disabled,
        loading: () => props.loading,
        id: props.id ?? generatedId,
        value: () => props.modelValue,
        defaultValue: props.defaultValue,
        onValueChange: (value) => emit("update:modelValue", value),
        open: () => props.open,
        onOpenChange: (value) => emit("update:open", value),
        closedContent: "unmounted",
        loop: () => props.loop,
        strings: () => stringsOf(env, "combobox", comboboxStrings),
        locale: () => env().locale,
      }),
    );
    AutoCompleteContext.provide({
      ...binding,
      input,
      wrapper,
      onInteractOutside: () => props.onInteractOutside,
    });
    useFormReset(
      () => formAnchor.value,
      () => [
        binding.read().syncValue(props.defaultValue ?? ""),
        binding
          .read()
          .syncInputValue(props.defaultInputValue ?? binding.read().getSelectedItem()?.label ?? ""),
      ],
    );
    useSync(
      () => props.modelValue ?? binding.state.value.value,
      () => announceFormValue(formAnchor.value),
    );
    whileOn(
      () => binding.read().isOpen() && props.loading,
      () => sayInRegion(status.value, stringsOf(env, "combobox", comboboxStrings).loading),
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
          ...diagnosed({ name: "AutoComplete", label: "AutoComplete", visible: "AutoComplete" }),
          class: ["wui-autocomplete", attrs.class],
        },
        [
          h("div", { ref: wrapper, class: "wui-autocomplete__wrapper" }, [
            h("input", {
              ...partProps(
                fieldValidityProps(
                  controller.getInputProps(),
                  field?.read(),
                  formFieldInvalid(form?.read(), props.name),
                  {
                    "aria-label": props.label ?? (attrs["aria-label"] as string | undefined),
                    "aria-labelledby": attrs["aria-labelledby"] as string | undefined,
                    "aria-describedby": attrs["aria-describedby"] as string | undefined,
                  },
                ),
                withListener({ placeholder: props.placeholder }, "onInput", (event: Event) => {
                  if (event.defaultPrevented) return;
                  controller.setInputValue((event.currentTarget as HTMLInputElement).value);
                }),
              ),
              ref: input,
              class: "wui-autocomplete__input",
            }),
            props.clearable && controller.canClear()
              ? h(
                  "button",
                  {
                    ...partProps(
                      controller.getClearTriggerProps(),
                      withListener({}, "onClick", (event: Event) => {
                        if (event.defaultPrevented) return;
                        focusAfterRender(input.value);
                      }),
                    ),
                    class: "wui-autocomplete__clear",
                  },
                  glyph("close"),
                )
              : null,
            controller.isOpen()
              ? h(AutoCompleteList, null, () => [
                  h(
                    "div",
                    { ...partProps(controller.getContentProps(labelOf(input.value))) },
                    controller.getItems().map((suggestion) =>
                      h(Fragment, { key: suggestion?.value }, [
                        h(
                          "div",
                          {
                            ...partProps(
                              controller.getItemProps(controller.indexOf(suggestion?.value)),
                            ),
                            class: "wui-autocomplete__item",
                          },
                          slots.option?.({ option: suggestion }) ?? suggestion?.label,
                        ),
                      ]),
                    ),
                  ),
                  props.loading
                    ? h("div", { class: "wui-autocomplete__loading" }, [
                        h(
                          "span",
                          { "aria-hidden": "true" },
                          stringsOf(env, "combobox", comboboxStrings).loading,
                        ),
                        h("span", {
                          ...partProps(controller.getLoadingProps()),
                          ref: status,
                          class: "wui-sr-only",
                        }),
                      ])
                    : null,
                  !props.loading && controller.getItems().length === 0
                    ? (slots.emptyState?.() ??
                      h(
                        "div",
                        {
                          ...partProps(controller.getEmptyProps()),
                          class: "wui-autocomplete__empty",
                        },
                        props.emptyText ?? stringsOf(env, "combobox", comboboxStrings).empty,
                      ))
                    : null,
                ])
              : null,
          ]),
          props.name !== undefined
            ? h("input", {
                ...partProps(
                  controller.getHiddenInputProps(props.name, props.required, props.disabled),
                  { form: props.form },
                ),
              })
            : null,
          h("input", {
            "data-wui-component": "autocomplete",
            "data-part": "hiddenInput",
            "data-wui-name": props.name,
            "data-wui-control": controller.getInputProps()?.attributes?.id,
            "data-required": props.required ? "" : undefined,
            type: props.required ? "text" : "hidden",
            form: props.form,
            tabindex: "-1",
            "aria-hidden": "true",
            autocomplete: "off",
            required: props.required,
            disabled: props.disabled,
            value: props.modelValue ?? binding.state.value.value,
            ref: formAnchor,
            class: [props.required && "wui-sr-only"],
          }),
        ],
      );
    };
  },
});

/**
 * The open list, which the autocomplete renders itself and fills: the listbox of the options the
 * text leaves, and beside it the loading status or what it says when none is left.
 */
export const AutoCompleteList = /* @__PURE__ */ defineComponent({
  name: "WuiAutoCompleteList",
  inheritAttrs: false,
  props: {
    /**
     * Render the single child element in place of this part's own element, with the part's props
     * merged onto it; what the part would render inside it is the child's own.
     */
    asChild: Boolean,
  },
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  setup(props, { attrs, slots }) {
    const root = AutoCompleteContext.use("AutoCompleteList");
    const element = ref<HTMLElement | null>(null);
    useOutsidePress(
      () => [element.value, root.wrapper.value],
      root.controller,
      () => root.read().isOpen(),
      () => root.onInteractOutside(),
    );
    useOverlayLayer(
      () => root.read().isOpen(),
      () => element.value,
      (element: HTMLElement) =>
        showOverlay(element, {
          anchor: root.input.value,
          offset: 4,
          matchWidth: true,
          onDismiss: () => root.read().close(),
        }),
    );
    return () => {
      root.read();
      return ((ownProps) =>
        props.asChild
          ? asChild(slots.default?.(), ownProps)
          : h("div", ownProps, slots.default?.()))({
        ...withListener(attrs, "onMousedown", (event: Event) => event.preventDefault()),
        ref: element,
        ...diagnosed({ overlay: ["AutoComplete"] }),
        class: ["wui-autocomplete__list", attrs.class],
      });
    };
  },
});
