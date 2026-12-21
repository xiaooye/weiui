// Generated from packages/core/src/blueprint/components/transfer.ts by packages/vue/scripts/generate.ts: change the blueprint, not this file.
// @generated 1b6421b72fb8b723
import {
  announceFormValue,
  type CollectionItem,
  createTransferController,
  fieldValidityProps,
  formFieldInvalid,
  type ListboxFilter,
  type TransferController,
  transferStrings,
} from "@weiui/core";
import { defineComponent, Fragment, h, type PropType, ref, useId } from "vue";
import { stringsOf, useConfig } from "../binding/config";
import { createContext } from "../binding/context";
import { useDomProperties, useSync } from "../binding/page";
import { addStyle, partProps, withListener } from "../binding/part-props";
import { type BindingOf, bindController } from "../binding/use-core-controller";
import { FieldContext } from "../Field/Field";
import { FormContext } from "../Form/Form";

export const TransferContext =
  /* @__PURE__ */ createContext<BindingOf<TransferController>>("Transfer");

export const Transfer = /* @__PURE__ */ defineComponent({
  name: "WuiTransfer",
  inheritAttrs: false,
  props: {
    /** The ID its parts' IDs are derived from. Generated when absent. */
    id: String,
    /**
     * Every item, on either side. An item is on the target side while its value is a target
     * value.
     */
    sourceItems: { type: Array as PropType<readonly CollectionItem[]>, required: true },
    /**
     * Items that may be on the target side without being among `sourceItems`. While the transfer
     * holds its own target values and is given no `defaultTargetValues`, they start on the target
     * side.
     */
    targetItems: { type: Array as PropType<readonly CollectionItem[]> },
    /**
     * The owner's targetValues, while it holds one: shown as given, and changes are only
     * reported. `v-model:targetValues`.
     */
    targetValues: { type: Array as PropType<readonly string[]> },
    /** The target values at first, while the transfer holds its own. */
    defaultTargetValues: { type: Array as PropType<readonly string[]> },
    /** Whether an item is among those a list's search asks for, read each time it is needed. */
    filter: { type: Function as PropType<ListboxFilter<CollectionItem>> },
    /** The source list's heading, which also names its select-all box and search. */
    sourceTitle: String,
    /** The target list's heading. */
    targetTitle: String,
    /** The name each value is submitted under with a form: a hidden input carries each. */
    name: String,
    /** The ID of the form the values are submitted with, when not the one it is in. */
    form: String,
    /** The form is invalid while no value is chosen. */
    required: Boolean,
    /** Shows a search field above each list that narrows it by its items' labels. */
    searchable: Boolean,
    /** What each empty search field reads. Default: the strings table's. */
    searchPlaceholder: String,
  },
  emits: { "update:targetValues": (_value: readonly string[]) => true },
  setup(props, { attrs, emit }) {
    const env = useConfig();
    const generatedId = useId();
    const field = FieldContext.optional();
    const form = FormContext.optional();
    const sourceSelectAll = ref<HTMLElement | null>(null);
    const targetSelectAll = ref<HTMLElement | null>(null);
    const formAnchor = ref<HTMLElement | null>(null);
    const binding = bindController(() =>
      createTransferController({
        id: props.id ?? generatedId,
        sourceItems: () => props.sourceItems,
        targetItems: () => props.targetItems,
        targetValues: () => props.targetValues,
        defaultTargetValues: props.defaultTargetValues,
        onTargetValuesChange: (value) => emit("update:targetValues", [...value]),
        filter: () => props.filter,
        sourceTitle: () => props.sourceTitle,
        targetTitle: () => props.targetTitle,
        locale: () => env().locale,
        strings: () => env().strings?.transfer,
      }),
    );
    TransferContext.provide(binding);
    useDomProperties(
      () => sourceSelectAll.value,
      () => ({
        checked: binding.read().getCheckedState("source") === true,
        indeterminate: binding.read().getCheckedState("source") === "mixed",
      }),
    );
    useDomProperties(
      () => targetSelectAll.value,
      () => ({
        checked: binding.read().getCheckedState("target") === true,
        indeterminate: binding.read().getCheckedState("target") === "mixed",
      }),
    );
    useSync(
      () => props.targetValues ?? [...binding.state.value.targetValues],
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
          class: ["wui-transfer", attrs.class],
        },
        [
          h(
            "div",
            { ...partProps(controller.getPanelProps("source")), class: "wui-transfer__list" },
            [
              h("div", { class: "wui-transfer__header" }, [
                h("label", { class: "wui-transfer__header-label" }, [
                  h("input", {
                    ...partProps(controller.getSelectAllProps("source")),
                    ref: sourceSelectAll,
                    class: "wui-transfer__select-all",
                  }),
                  h(
                    "span",
                    null,
                    props.sourceTitle ?? stringsOf(env, "transfer", transferStrings).sourceTitle,
                  ),
                ]),
                h(
                  "span",
                  addStyle(
                    {},
                    {
                      "font-size": "var(--wui-font-size-xs)",
                      color: "var(--wui-color-muted-foreground)",
                    },
                  ),
                  controller.getCount("source")?.checked === undefined ||
                    controller.getCount("source")?.shown === undefined
                    ? undefined
                    : `${controller.getCount("source")?.checked}/${controller.getCount("source")?.shown}`,
                ),
              ]),
              props.searchable
                ? h(
                    "div",
                    { class: "wui-transfer__search-wrap" },
                    h("input", {
                      ...partProps(
                        controller.getSearchProps("source"),
                        withListener(
                          {
                            placeholder:
                              props.searchPlaceholder ??
                              stringsOf(env, "transfer", transferStrings).searchPlaceholder,
                          },
                          "onInput",
                          (event: Event) => {
                            if (event.defaultPrevented) return;
                            controller.setSearch(
                              "source",
                              (event.currentTarget as HTMLInputElement).value,
                            );
                          },
                        ),
                      ),
                      class: "wui-transfer__search",
                    }),
                  )
                : null,
              h(
                "div",
                { ...partProps(controller.getListProps("source")), class: "wui-transfer__items" },
                controller.getItems("source").map((sourceItem, sourceIndex) =>
                  h(Fragment, { key: sourceItem?.value }, [
                    h(
                      "div",
                      {
                        ...partProps(controller.getItemProps("source", sourceIndex)),
                        class: "wui-transfer__item",
                      },
                      [
                        h("input", {
                          ...partProps(controller.getItemCheckboxProps("source", sourceIndex)),
                        }),
                        sourceItem?.label,
                      ],
                    ),
                  ]),
                ),
              ),
            ],
          ),
          h(
            "div",
            { ...partProps(controller.getControlsProps()), class: "wui-transfer__actions" },
            [
              h(
                "button",
                {
                  ...partProps(controller.getMoveTriggerProps("source", "all")),
                  class: "wui-transfer__move-btn",
                },
                "»",
              ),
              h(
                "button",
                {
                  ...partProps(controller.getMoveTriggerProps("source", "checked")),
                  class: "wui-transfer__move-btn",
                },
                "›",
              ),
              h(
                "button",
                {
                  ...partProps(controller.getMoveTriggerProps("target", "checked")),
                  class: "wui-transfer__move-btn",
                },
                "‹",
              ),
              h(
                "button",
                {
                  ...partProps(controller.getMoveTriggerProps("target", "all")),
                  class: "wui-transfer__move-btn",
                },
                "«",
              ),
            ],
          ),
          h(
            "div",
            { ...partProps(controller.getPanelProps("target")), class: "wui-transfer__list" },
            [
              h("div", { class: "wui-transfer__header" }, [
                h("label", { class: "wui-transfer__header-label" }, [
                  h("input", {
                    ...partProps(controller.getSelectAllProps("target")),
                    ref: targetSelectAll,
                    class: "wui-transfer__select-all",
                  }),
                  h(
                    "span",
                    null,
                    props.targetTitle ?? stringsOf(env, "transfer", transferStrings).targetTitle,
                  ),
                ]),
                h(
                  "span",
                  addStyle(
                    {},
                    {
                      "font-size": "var(--wui-font-size-xs)",
                      color: "var(--wui-color-muted-foreground)",
                    },
                  ),
                  controller.getCount("target")?.checked === undefined ||
                    controller.getCount("target")?.shown === undefined
                    ? undefined
                    : `${controller.getCount("target")?.checked}/${controller.getCount("target")?.shown}`,
                ),
              ]),
              props.searchable
                ? h(
                    "div",
                    { class: "wui-transfer__search-wrap" },
                    h("input", {
                      ...partProps(
                        controller.getSearchProps("target"),
                        withListener(
                          {
                            placeholder:
                              props.searchPlaceholder ??
                              stringsOf(env, "transfer", transferStrings).searchPlaceholder,
                          },
                          "onInput",
                          (event: Event) => {
                            if (event.defaultPrevented) return;
                            controller.setSearch(
                              "target",
                              (event.currentTarget as HTMLInputElement).value,
                            );
                          },
                        ),
                      ),
                      class: "wui-transfer__search",
                    }),
                  )
                : null,
              h(
                "div",
                { ...partProps(controller.getListProps("target")), class: "wui-transfer__items" },
                controller.getItems("target").map((targetItem, targetIndex) =>
                  h(Fragment, { key: targetItem?.value }, [
                    h(
                      "div",
                      {
                        ...partProps(controller.getItemProps("target", targetIndex)),
                        class: "wui-transfer__item",
                      },
                      [
                        h("input", {
                          ...partProps(controller.getItemCheckboxProps("target", targetIndex)),
                        }),
                        targetItem?.label,
                      ],
                    ),
                  ]),
                ),
              ),
            ],
          ),
          props.name !== undefined
            ? (props.targetValues ?? [...binding.state.value.targetValues]).map((entry) =>
                h(Fragment, { key: entry }, [
                  h("input", {
                    "data-wui-component": "transfer",
                    "data-part": "hiddenInput",
                    type: "hidden",
                    name: props.name,
                    form: props.form,
                    value: entry,
                    disabled: false,
                    "data-required": props.required ? "" : undefined,
                    "aria-hidden": "true",
                  }),
                ]),
              )
            : null,
          h("input", {
            "data-wui-component": "transfer",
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
            disabled: false,
            value: props.targetValues ?? [...binding.state.value.targetValues],
            ref: formAnchor,
            class: [props.required && "wui-sr-only"],
          }),
        ],
      );
    };
  },
});
