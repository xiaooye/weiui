// Generated from packages/core/src/blueprint/components/pagination.ts by packages/vue/scripts/generate.ts: change the blueprint, not this file.
// @generated 046d7135770a8e25
import {
  createPaginationController,
  formatFor,
  type PaginationController,
  paginationStrings,
} from "@weiui/core";
import { defineComponent, Fragment, h, type PropType, useId } from "vue";
import { stringsOf, useConfig } from "../binding/config";
import { createContext } from "../binding/context";
import { ownerHeld } from "../binding/diagnostics";
import { partProps } from "../binding/part-props";
import { type BindingOf, bindController } from "../binding/use-core-controller";

export const PaginationContext =
  /* @__PURE__ */ createContext<BindingOf<PaginationController>>("Pagination");

export const Pagination = /* @__PURE__ */ defineComponent({
  name: "WuiPagination",
  inheritAttrs: false,
  props: {
    /** The ID its parts' IDs are derived from. Generated when absent. */
    id: String,
    totalPages: { type: Number, default: 1 },
    /** How many pages to show on each side of the current one. */
    siblingCount: { type: Number, default: 1 },
    /**
     * The owner's page, while it holds one: shown as given, and changes are only reported.
     * `v-model:page`.
     */
    page: Number,
    /** The page at first, while it holds its own state. */
    defaultPage: { type: Number, default: 1 },
    /**
     * The owner's pageSize, while it holds one: shown as given, and changes are only reported.
     * `v-model:pageSize`.
     */
    pageSize: Number,
    /** The pageSize at first, while it holds its own state. */
    defaultPageSize: Number,
    /** The number of records across all pages, for `getShownRange`. */
    total: Number,
    /** The size variant, as `data-size` on the root. */
    size: { type: String as PropType<"sm" | "md" | "lg">, default: "md" },
    /** Shows the moves to the first and last page. */
    showFirstLast: Boolean,
    /** Shows the records shown against `total` ("1–10 of 95"). */
    showTotal: Boolean,
    /** Shows a field that goes to the page typed. */
    jumpInput: Boolean,
    /** The page sizes offered, by a native select; none without it. */
    pageSizeOptions: { type: Array as PropType<number[]> },
  },
  emits: { "update:page": (_value: number) => true, "update:pageSize": (_value: number) => true },
  setup(props, { attrs, emit }) {
    const env = useConfig();
    const generatedId = useId();
    ownerHeld("Pagination", props, ["page"]);
    const binding = bindController(() =>
      createPaginationController({
        id: props.id ?? generatedId,
        totalPages: () => props.totalPages,
        siblingCount: () => props.siblingCount,
        page: () => props.page,
        defaultPage: props.defaultPage,
        onPageChange: (value) => emit("update:page", value),
        pageSize: () => props.pageSize,
        defaultPageSize: props.defaultPageSize,
        onPageSizeChange: (value) => emit("update:pageSize", value),
        total: () => props.total,
        size: props.size,
        locale: () => env().locale,
        strings: () => env().strings?.pagination,
      }),
    );
    PaginationContext.provide(binding);
    return () => {
      const controller = binding.read();
      return h(
        "nav",
        { ...partProps(controller.getRootProps(), attrs), class: ["wui-pagination", attrs.class] },
        [
          props.showTotal && controller.getRangeText() !== undefined
            ? h("span", { class: "wui-pagination__total" }, controller.getRangeText())
            : null,
          props.showFirstLast
            ? h(
                "button",
                { ...partProps(controller.getFirstProps()), class: "wui-pagination__btn" },
                "«",
              )
            : null,
          h(
            "button",
            { ...partProps(controller.getPreviousProps()), class: "wui-pagination__btn" },
            "‹",
          ),
          controller.getPageItems().map((entry) =>
            h(
              Fragment,
              {
                key:
                  entry?.type === "page"
                    ? entry?.page === undefined
                      ? undefined
                      : `${entry?.page}`
                    : entry?.side === undefined
                      ? undefined
                      : `gap-${entry?.side}`,
              },
              [
                entry?.type === "page"
                  ? h(
                      "button",
                      {
                        ...partProps(controller.getItemProps(entry?.page)),
                        class: "wui-pagination__btn",
                      },
                      formatFor(env().locale)?.number(entry?.page),
                    )
                  : h(
                      "span",
                      {
                        ...partProps(controller.getEllipsisProps()),
                        class: "wui-pagination__ellipsis",
                      },
                      "…",
                    ),
              ],
            ),
          ),
          h(
            "button",
            { ...partProps(controller.getNextProps()), class: "wui-pagination__btn" },
            "›",
          ),
          props.showFirstLast
            ? h(
                "button",
                { ...partProps(controller.getLastProps()), class: "wui-pagination__btn" },
                "»",
              )
            : null,
          props.pageSizeOptions !== undefined
            ? h("label", { class: "wui-pagination__page-size" }, [
                h(
                  "span",
                  { class: "wui-pagination__page-size-label" },
                  stringsOf(env, "pagination", paginationStrings).pageSizeLabel,
                ),
                h(
                  "select",
                  {
                    ...partProps(controller.getPageSizeSelectProps()),
                    class: "wui-pagination__page-size-select",
                  },
                  props.pageSizeOptions.map((option) =>
                    h(Fragment, { key: option }, [h("option", { value: option }, option)]),
                  ),
                ),
              ])
            : null,
          props.jumpInput
            ? h("span", { class: "wui-pagination__jump" }, [
                h(
                  "span",
                  { class: "wui-pagination__jump-label" },
                  stringsOf(env, "pagination", paginationStrings).jumpLabel,
                ),
                h("input", {
                  ...partProps(controller.getJumpInputProps()),
                  class: "wui-pagination__jump-input",
                }),
              ])
            : null,
        ],
      );
    };
  },
});
