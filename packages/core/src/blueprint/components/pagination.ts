/*
 * A pagination: a navigation landmark of page buttons, with a gap for each run of pages left out;
 * the moves to the first, previous, next and last page; optionally the records shown, a page-size
 * select and a field that jumps to a page.
 */
import {
  and,
  asModel,
  asProp,
  blueprint,
  call,
  concat,
  defined,
  each,
  el,
  eq,
  get,
  ifElse,
  invoke,
  item,
  prop,
  provided,
  string,
  text,
  when,
} from "../format";

const entry = (key: string) => get(item("entry"), key);
const move = (part: string, glyph: string) =>
  el("button", { part, class: ["wui-pagination__btn"], children: [glyph] });

export const pagination = blueprint({
  name: "Pagination",
  controller: "Pagination",
  options: {
    totalPages: asProp({ default: 1 }),
    siblingCount: asProp(),
    page: asModel({ current: call("getPage") }),
    pageSize: asModel({ current: call("getPageSize") }),
    total: asProp(),
    // As React's: medium unless told otherwise, one of three sizes.
    size: asProp({ default: "md", type: '"sm" | "md" | "lg"' }),
  },
  parts: {
    Pagination: {
      tag: "nav",
      part: "root",
      class: ["wui-pagination"],
      props: {
        showFirstLast: {
          type: "boolean",
          description: "Shows the moves to the first and last page.",
        },
        showTotal: {
          type: "boolean",
          description: 'Shows the records shown against `total` ("1–10 of 95").',
        },
        jumpInput: { type: "boolean", description: "Shows a field that goes to the page typed." },
        pageSizeOptions: {
          type: "number[]",
          description: "The page sizes offered, by a native select; none without it.",
        },
      },
      children: [
        when(and(prop("showTotal"), defined(call("getRangeText"))), [
          el("span", { class: ["wui-pagination__total"], children: [text(call("getRangeText"))] }),
        ]),
        when(prop("showFirstLast"), [move("first", "«")]),
        move("previous", "‹"),
        each(
          call("getPageItems"),
          "entry",
          [
            when(
              eq(entry("type"), "page"),
              [
                el("button", {
                  part: "item",
                  args: [entry("page")],
                  class: ["wui-pagination__btn"],
                  children: [text(invoke(get(provided("format"), "number"), entry("page")))],
                }),
              ],
              [
                el("span", {
                  part: "ellipsis",
                  class: ["wui-pagination__ellipsis"],
                  children: ["…"],
                }),
              ],
            ),
          ],
          ifElse(eq(entry("type"), "page"), concat(entry("page")), concat("gap-", entry("side"))),
        ),
        move("next", "›"),
        when(prop("showFirstLast"), [move("last", "»")]),
        when(defined(prop("pageSizeOptions")), [
          el("label", {
            class: ["wui-pagination__page-size"],
            children: [
              el("span", {
                class: ["wui-pagination__page-size-label"],
                children: [text(string("pagination", "pageSizeLabel"))],
              }),
              el("select", {
                part: "pageSizeSelect",
                class: ["wui-pagination__page-size-select"],
                children: [
                  each(
                    prop("pageSizeOptions"),
                    "option",
                    [
                      el("option", {
                        attrs: { value: item("option") },
                        children: [text(item("option"))],
                      }),
                    ],
                    item("option"),
                  ),
                ],
              }),
            ],
          }),
        ]),
        when(prop("jumpInput"), [
          el("span", {
            class: ["wui-pagination__jump"],
            children: [
              el("span", {
                class: ["wui-pagination__jump-label"],
                children: [text(string("pagination", "jumpLabel"))],
              }),
              el("input", {
                part: "jumpInput",
                class: ["wui-pagination__jump-input"],
                children: [],
              }),
            ],
          }),
        ]),
      ],
    },
  },
});
