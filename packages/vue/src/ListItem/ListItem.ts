// Generated from packages/core/src/blueprint/components/list-item.ts by packages/vue/scripts/generate.ts: change the blueprint, not this file.
// @generated 488f83708cf18b60
import {
  arriveAt,
  createListItemController,
  cssLength,
  type ListItemAction,
  type ListItemChoice,
  type ListItemController,
  listItemStrings,
  readDirection,
  spacingInset,
} from "@weiui/core";
import {
  defineComponent,
  Fragment,
  h,
  type PropType,
  ref,
  type SlotsType,
  type VNode,
  type VNodeChild,
} from "vue";
import { stringsOf, useConfig } from "../binding/config";
import { createContext } from "../binding/context";
import { glyph } from "../binding/glyphs";
import { addStyle, partProps, useListens } from "../binding/part-props";
import { type BindingOf, bindController } from "../binding/use-core-controller";
import { whileOn } from "../binding/when";
import { ListContext } from "../List/List";
import { ListGroupContext } from "../ListGroup/ListGroup";

export const ListItemContext =
  /* @__PURE__ */ createContext<BindingOf<ListItemController>>("ListItem");

/** The classes of ListItem's variants, by prop and value. */
const listItemVariants = {
  variant: {
    row: "wui-list-item--row",
    bare: "wui-list-item--bare",
    cover: "wui-list-item--cover",
  },
  color: { default: "", warning: "wui-list-item--warning" },
} as const;

/**
 * One item: a title that is a link (`href`) or a button (`onSelect`) and takes a press anywhere
 * on the item, and slots around it whose own controls keep theirs.
 */
export const ListItem = /* @__PURE__ */ defineComponent({
  name: "WuiListItem",
  inheritAttrs: false,
  props: {
    /**
     * The values the setting it stands for may have, one of which is its `choice`: side by side
     * at its end where they are few and short and there is room, else in a menu the whole item
     * opens.
     */
    options: { type: Array as PropType<readonly ListItemChoice[]> },
    /** Which of `options` it has now. */
    choice: String,
    /** Where it leads: its title is a link, and a press anywhere on the item follows it. */
    href: String,
    /** Whether that leads off the site: it opens in a new tab. */
    external: { type: Boolean, default: undefined },
    /**
     * Whether the setting it stands for is on: the item is a switch then, and a press anywhere on
     * it asks for the other state. Not with `href`.
     */
    checked: { type: Boolean, default: undefined },
    /** Out of reach: it cannot be chosen, nor swiped. */
    disabled: Boolean,
    /** Whether it is the one open beside the list: tinted, and said so to a screen reader. */
    selected: Boolean,
    /** Whether it is the current one, what plays or runs now: its title takes the accent colour. */
    current: Boolean,
    /**
     * Whether what a press on it opens below it is open now: said to a screen reader on its
     * title. Left out, it opens nothing there.
     */
    expanded: { type: Boolean, default: undefined },
    /** What swiping it towards the end of the line does, by finger or pen. */
    swipeStart: { type: Object as PropType<ListItemAction<VNodeChild>> },
    /** What swiping it towards the start of the line does, by finger or pen. */
    swipeEnd: { type: Object as PropType<ListItemAction<VNodeChild>> },
    /** What the item is; the `title` slot can stand in for it. */
    title: String,
    /** Smaller text under the title; the `description` slot can stand in for it. */
    description: String,
    /**
     * What the setting it stands for is now, in faint text at its end. The `trailing` slot stands
     * in for it, for `checked` and for `chevron`.
     */
    value: String,
    /**
     * A handle at its end that moves it, in a List with `onReorder`: held by a finger or a mouse,
     * or with the arrow keys on it.
     */
    handle: Boolean,
    /**
     * The reader came for it, from a link or a search: it is scrolled into view and marked for a
     * moment, each time this turns true.
     */
    arrived: Boolean,
    /** The sign at its end that a press goes on from here: to a page, a choice. */
    chevron: Boolean,
    /** The most lines the title takes, the rest cut with an ellipsis. */
    titleLines: Number,
    /** The most lines the description takes, the rest cut with an ellipsis. */
    descriptionLines: Number,
    /**
     * The room between its edges and what it holds, on every side: a step of the spacing scale
     * (`--wui-spacing-<step>`). Unset: its own.
     */
    padding: {
      type: Number as PropType<
        0 | 0.5 | 1 | 1.5 | 2 | 2.5 | 3 | 3.5 | 4 | 5 | 6 | 8 | 10 | 12 | 16 | 20 | 24
      >,
    },
    /** Whether it was opened before: its title is fainter. */
    read: Boolean,
    /** A row without the thin line over it, where a picture at its start keeps the rows apart. */
    unlined: Boolean,
    /**
     * The room a row takes, over its List's. Default: the List's. A `dense` cover is a low one:
     * its words stand near its lower edge.
     */
    density: { type: String as PropType<"dense" | "comfortable" | "relaxed"> },
    /** A dot before its description, in the color of how the thing it stands for is. */
    status: { type: String as PropType<"success" | "warning" | "neutral"> },
    /**
     * The width kept for `meta`, whether it has any: for rows that share no List, a virtual
     * list's. A number is pixels.
     */
    metaWidth: { type: [Number, String] as PropType<string | number> },
    /**
     * The width kept for `trailing`, whether it has any: for rows that share no List, a virtual
     * list's. A number is pixels.
     */
    trailingWidth: { type: [Number, String] as PropType<string | number> },
    /**
     * @remarks `row` is inset from its edges and has a thin line over it. `bare` draws nothing: a
     * picture on top, the title under it, `meta` and `trailing` on the last line; it is there for
     * the press, the tint and the swipes. `cover` is its `leading`, a picture, with its words on
     * it.
     */
    variant: { type: String as PropType<"row" | "bare" | "cover">, default: undefined },
    /** @remarks `warning` gives its title the colour of something that needs a look. */
    color: { type: String as PropType<"default" | "warning">, default: undefined },
  },
  emits: {
    select: () => true,
    checkedChange: (_checked: boolean) => true,
    choiceChange: (_value: string) => true,
  },
  slots: Object as SlotsType<{
    title?: () => VNode[];
    description?: () => VNode[];
    leading?: () => VNode[];
    meta?: () => VNode[];
    trailing?: () => VNode[];
    default?: () => VNode[];
  }>,
  setup(supplied, { attrs, emit, slots }) {
    const listens = useListens();
    const env = useConfig();
    const fallback = { variant: "row", color: "default" };
    const props = new Proxy(supplied, {
      get(target, key) {
        const value = Reflect.get(target, key);
        if (value !== undefined || !Object.hasOwn(fallback, key)) return value;
        const name = key as keyof typeof fallback;
        return env().defaults?.ListItem?.[name] ?? fallback[name];
      },
    }) as typeof supplied & {
      [K in keyof typeof fallback]: Exclude<(typeof supplied)[K], undefined>;
    };
    const list = ListContext.optional();
    const listGroup = ListGroupContext.optional();
    const element = ref<HTMLElement | null>(null);
    const binding = bindController(() =>
      createListItemController({
        options: () => props.options,
        choice: () => props.choice,
        onChoiceChange: (value: string) => emit("choiceChange", value),
        href: () => props.href,
        external: () => props.external,
        onSelect: listens("select") ? () => emit("select") : undefined,
        checked: () => props.checked,
        onCheckedChange: (checked: boolean) => emit("checkedChange", checked),
        disabled: () => props.disabled,
        selected: () => props.selected,
        current: () => props.current,
        expanded: () => props.expanded,
        swipeStart: () => props.swipeStart,
        swipeEnd: () => props.swipeEnd,
        direction: readDirection,
      }),
    );
    ListItemContext.provide(binding);
    whileOn(
      () => props.arrived,
      () => arriveAt(element.value, "center"),
    );
    whileOn(
      () => props.selected,
      () => binding.read().markSelected(element.value),
    );
    return () => {
      const controller = binding.read();
      return h(
        "div",
        addStyle(
          {
            ...partProps(controller.getRootProps(), {
              role: list !== undefined || listGroup?.read() !== undefined ? "listitem" : undefined,
              ...attrs,
            }),
            ref: element,
            class: [
              "wui-list-item",
              (props.density ?? list?.density ?? "comfortable") === "dense" &&
                "wui-list-item--dense",
              (props.density ?? list?.density ?? "comfortable") === "relaxed" &&
                "wui-list-item--relaxed",
              !(controller.getElement() === "div") && "wui-list-item--pressable",
              controller.isSwipeable() && "wui-list-item--swipeable",
              slots.leading !== undefined && "wui-list-item--led",
              (slots.description !== undefined || props.description !== undefined) &&
                "wui-list-item--described",
              slots.trailing !== undefined && !slots.meta !== undefined && "wui-list-item--control",
              props.handle && "wui-list-item--handled",
              props.read && "wui-list-item--read",
              props.current && "wui-list-item--current",
              props.unlined && "wui-list-item--unlined",
              props.metaWidth !== undefined && "wui-list-item--meta-width",
              props.trailingWidth !== undefined && "wui-list-item--trailing-width",
              props.status !== undefined && `wui-list-item--status-${props.status}`,
              listItemVariants.variant[props.variant],
              listItemVariants.color[props.color],
              attrs.class,
            ],
          },
          {
            "--wui-list-item-meta-width": cssLength(props.metaWidth),
            "--wui-list-item-trailing-width": cssLength(props.trailingWidth),
            padding: spacingInset(props.padding),
          },
        ),
        [
          controller.getAction("start") !== undefined
            ? h(
                "div",
                {
                  ...partProps(controller.getActionProps("start")),
                  class: "wui-list-item__action",
                },
                h("span", { class: "wui-list-item__action-label" }, [
                  controller.getAction("start")?.icon !== undefined
                    ? controller.getAction("start")?.icon
                    : null,
                  controller.getAction("start")?.label,
                ]),
              )
            : null,
          controller.getAction("end") !== undefined
            ? h(
                "div",
                { ...partProps(controller.getActionProps("end")), class: "wui-list-item__action" },
                h("span", { class: "wui-list-item__action-label" }, [
                  controller.getAction("end")?.icon !== undefined
                    ? controller.getAction("end")?.icon
                    : null,
                  controller.getAction("end")?.label,
                ]),
              )
            : null,
          controller.getElement() === "a"
            ? h("a", { ...partProps(controller.getLinkProps()), class: "wui-list-item__link" }, [
                h(
                  "span",
                  addStyle(
                    {
                      class: [
                        "wui-list-item__title",
                        props.titleLines !== undefined && "wui-lines",
                      ],
                    },
                    { "--wui-lines": props.titleLines },
                  ),
                  slots.title?.() ?? props.title,
                ),
                props.selected
                  ? [
                      " ",
                      h(
                        "span",
                        { class: "wui-sr-only" },
                        stringsOf(env, "listItem", listItemStrings).selected,
                      ),
                    ]
                  : null,
              ])
            : [
                controller.getElement() === "button"
                  ? h(
                      "button",
                      { ...partProps(controller.getLinkProps()), class: "wui-list-item__link" },
                      [
                        h(
                          "span",
                          addStyle(
                            {
                              class: [
                                "wui-list-item__title",
                                props.titleLines !== undefined && "wui-lines",
                              ],
                            },
                            { "--wui-lines": props.titleLines },
                          ),
                          slots.title?.() ?? props.title,
                        ),
                        props.selected
                          ? [
                              " ",
                              h(
                                "span",
                                { class: "wui-sr-only" },
                                stringsOf(env, "listItem", listItemStrings).selected,
                              ),
                            ]
                          : null,
                      ],
                    )
                  : h("div", { class: "wui-list-item__name" }, [
                      h(
                        "span",
                        addStyle(
                          {
                            class: [
                              "wui-list-item__title",
                              props.titleLines !== undefined && "wui-lines",
                            ],
                          },
                          { "--wui-lines": props.titleLines },
                        ),
                        slots.title?.() ?? props.title,
                      ),
                      props.selected
                        ? [
                            " ",
                            h(
                              "span",
                              { class: "wui-sr-only" },
                              stringsOf(env, "listItem", listItemStrings).selected,
                            ),
                          ]
                        : null,
                    ]),
              ],
          slots.description !== undefined || props.description !== undefined
            ? h(
                "div",
                addStyle(
                  {
                    class: [
                      "wui-list-item__description",
                      props.descriptionLines !== undefined && "wui-lines",
                    ],
                  },
                  { "--wui-lines": props.descriptionLines },
                ),
                slots.description?.() ?? props.description,
              )
            : null,
          slots.leading !== undefined
            ? h("div", { class: "wui-list-item__leading" }, slots.leading?.())
            : null,
          slots.meta !== undefined || props.metaWidth !== undefined
            ? h("div", { class: "wui-list-item__meta" }, slots.meta?.())
            : null,
          slots.trailing !== undefined || props.trailingWidth !== undefined
            ? h("div", { class: "wui-list-item__trailing" }, slots.trailing?.())
            : null,
          !slots.trailing !== undefined &&
          (props.value !== undefined || props.chevron || props.checked !== undefined)
            ? h("div", { class: ["wui-list-item__trailing", "wui-list-item__setting"] }, [
                props.value !== undefined
                  ? h("span", { class: "wui-list-item__value" }, props.value)
                  : null,
                props.checked !== undefined
                  ? h("span", {
                      "aria-hidden": "true",
                      class: [
                        "wui-list-item__switch",
                        props.checked && "wui-list-item__switch--on",
                      ],
                    })
                  : null,
                props.chevron
                  ? h(
                      "span",
                      { "aria-hidden": "true", class: "wui-list-item__chevron" },
                      glyph("chevron-left"),
                    )
                  : null,
              ])
            : null,
          props.options !== undefined && !slots.trailing !== undefined
            ? h(
                "div",
                {
                  class: [
                    "wui-list-item__trailing",
                    "wui-list-item__choice",
                    controller.isChoiceShort() &&
                      !controller.isChoiceTiny() &&
                      "wui-list-item__choice--short",
                    controller.isChoiceTiny() && "wui-list-item__choice--tiny",
                  ],
                },
                [
                  controller.isChoiceShort()
                    ? h(
                        "fieldset",
                        {
                          ...partProps(controller.getChoicesProps()),
                          class: "wui-list-item__choices",
                        },
                        [
                          h("legend", { class: "wui-sr-only" }, props.title),
                          props.options.map((option) =>
                            h(Fragment, { key: option?.value }, [
                              h(
                                "button",
                                { ...partProps(controller.getChoiceProps(option)) },
                                option?.label,
                              ),
                            ]),
                          ),
                        ],
                      )
                    : null,
                  h("label", { class: "wui-list-item__select" }, [
                    h("span", { class: "wui-sr-only" }, props.title),
                    h(
                      "span",
                      { "aria-hidden": "true", class: "wui-list-item__value" },
                      controller.getChoiceLabel(),
                    ),
                    h(
                      "span",
                      { "aria-hidden": "true", class: "wui-list-item__chevron" },
                      glyph("chevron-down"),
                    ),
                    h(
                      "select",
                      { ...partProps(controller.getSelectProps()) },
                      props.options.map((option) =>
                        h(Fragment, { key: option?.value }, [
                          h(
                            "option",
                            { value: option?.value, disabled: option?.disabled },
                            option?.label,
                          ),
                        ]),
                      ),
                    ),
                  ]),
                ],
              )
            : null,
          props.handle
            ? h("button", {
                ...partProps(controller.getHandleProps(), {
                  "aria-label": stringsOf(env, "listItem", listItemStrings).move,
                }),
                class: "wui-list-item__handle",
              })
            : null,
          slots.default !== undefined
            ? h(
                "div",
                { ...partProps(controller.getContentProps()), class: "wui-list-item__content" },
                slots.default?.(),
              )
            : null,
        ],
      );
    };
  },
});
