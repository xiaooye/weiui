// Generated from packages/core/src/blueprint/components/feed-card.ts by packages/vue/scripts/generate.ts: change the blueprint, not this file.
// @generated d7586f0dcc871b37
import {
  createFeedCardController,
  cssLength,
  type FeedCardController,
  feedCardStrings,
  type ListItemAction,
  readDirection,
  spacingInset,
} from "@weiui/core";
import {
  defineComponent,
  h,
  type PropType,
  ref,
  type SlotsType,
  type VNode,
  type VNodeChild,
} from "vue";
import { stringsOf, useConfig } from "../binding/config";
import { createContext } from "../binding/context";
import { addStyle, partProps, useListens } from "../binding/part-props";
import { type BindingOf, bindController } from "../binding/use-core-controller";
import { whileOn } from "../binding/when";

export const FeedCardContext =
  /* @__PURE__ */ createContext<BindingOf<FeedCardController>>("FeedCard");

/** The classes of FeedCard's variants, by prop and value. */
const feedCardVariants = {
  density: { row: "wui-feed-card--row", tile: "wui-feed-card--tile", full: "wui-feed-card--full" },
} as const;

/**
 * One entry of a feed: who wrote it, its title, a text that folds, its pictures or its clip,
 * small facts and what can be done with it. A press anywhere on it is that of its title; the
 * controls in its slots keep theirs.
 */
export const FeedCard = /* @__PURE__ */ defineComponent({
  name: "WuiFeedCard",
  inheritAttrs: false,
  props: {
    /**
     * The owner's textOpen, while it holds one: shown as given, and changes are only reported.
     * `v-model:textOpen`.
     */
    textOpen: { type: Boolean, default: undefined },
    /** Whether all of the text shows at first. */
    defaultTextOpen: { type: Boolean, default: false },
    /** Out of reach: it cannot be chosen, nor swiped. */
    disabled: Boolean,
    /** Where it leads: its title is a link, and a press anywhere on the item follows it. */
    href: String,
    /** Whether that leads off the site: it opens in a new tab. */
    external: { type: Boolean, default: undefined },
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
    /** What the entry is; the `title` slot can stand in for it. */
    title: String,
    /** The most lines the title takes. */
    titleLines: Number,
    /** The lines kept for the title, whether it takes them: cards beside each other end level. */
    titleRoom: Number,
    /** Has the title be a heading of this level: an entry that is open. */
    headingLevel: { type: Number as PropType<1 | 2 | 3 | 4 | 5 | 6> },
    /**
     * Without a surface and its padding, for a `tile` or a `full` one on a paper that is there
     * already.
     */
    plain: Boolean,
    /** Who wrote it. */
    author: String,
    /** Where it is from, after the author. */
    source: String,
    /** When it was written, in words. */
    time: String,
    /** How it begins; the `text` slot can stand in for it. */
    text: String,
    /**
     * The lines the text is folded to. A longer one gets a button that shows all of it, on the
     * last of these lines, so that nothing moves when it comes.
     */
    textLines: Number,
    /**
     * The shape kept for the `media`, width by height ("4 / 3", 1.5): its place is there before a
     * picture is. Default: 3 / 2.
     */
    mediaRatio: { type: [Number, String] as PropType<string | number> },
    /**
     * How wide the media of a `row` is; a number is pixels. Default: 72 to 96 pixels, by the
     * room.
     */
    mediaWidth: { type: [Number, String] as PropType<string | number> },
    /** The media of a `tile` reaches the card's edges. */
    flushMedia: Boolean,
    /** Small text on the media: how long a clip is, "+6" for more pictures. */
    mediaLabel: String,
    /** How far the reader came with it, 0 to 1: a line under the media. */
    progress: Number,
    /** Small text at its foot; the `facts` slot can stand in for it. */
    facts: String,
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
    /** A color that shines over it from its corner: its site's. */
    tint: String,
    /**
     * @remarks `row`: a dense line of a list, its picture small at the end and its buttons on the
     * last line beside it. `tile`: a card of a wall, its picture over the words. `full`: one
     * below the other at reading width, large, its picture whole.
     */
    density: { type: String as PropType<"row" | "tile" | "full">, default: undefined },
  },
  emits: { "update:textOpen": (_value: boolean) => true, select: () => true },
  slots: Object as SlotsType<{
    title?: () => VNode[];
    avatar?: () => VNode[];
    byline?: () => VNode[];
    text?: () => VNode[];
    media?: () => VNode[];
    facts?: () => VNode[];
    actions?: () => VNode[];
    default?: () => VNode[];
    cover?: () => VNode[];
  }>,
  setup(supplied, { attrs, emit, slots }) {
    const listens = useListens();
    const env = useConfig();
    const fallback = { density: "tile" };
    const props = new Proxy(supplied, {
      get(target, key) {
        const value = Reflect.get(target, key);
        if (value !== undefined || !Object.hasOwn(fallback, key)) return value;
        const name = key as keyof typeof fallback;
        return env().defaults?.FeedCard?.[name] ?? fallback[name];
      },
    }) as typeof supplied & {
      [K in keyof typeof fallback]: Exclude<(typeof supplied)[K], undefined>;
    };
    const element = ref<HTMLElement | null>(null);
    const text = ref<HTMLElement | null>(null);
    const binding = bindController(() =>
      createFeedCardController({
        textOpen: () => props.textOpen,
        defaultTextOpen: props.defaultTextOpen,
        onTextOpenChange: (value) => emit("update:textOpen", value),
        disabled: () => props.disabled,
        href: () => props.href,
        external: () => props.external,
        onSelect: listens("select") ? () => emit("select") : undefined,
        selected: () => props.selected,
        current: () => props.current,
        expanded: () => props.expanded,
        swipeStart: () => props.swipeStart,
        swipeEnd: () => props.swipeEnd,
        direction: readDirection,
        locale: () => env().locale,
        strings: () => env().strings?.feedCard,
      }),
    );
    FeedCardContext.provide(binding);
    whileOn(
      () => props.selected,
      () => binding.read().markSelected(element.value),
    );
    whileOn(
      () => props.textLines !== undefined && (slots.text !== undefined || props.text !== undefined),
      () => binding.read().observeText(text.value),
    );
    return () => {
      const controller = binding.read();
      return h(
        "article",
        addStyle(
          {
            ...partProps(controller.getRootProps(), attrs),
            ref: element,
            class: [
              "wui-list-item",
              "wui-feed-card",
              !(controller.getElement() === "div") && "wui-list-item--pressable",
              controller.isSwipeable() && "wui-list-item--swipeable",
              props.read && "wui-list-item--read",
              props.current && "wui-list-item--current",
              slots.avatar !== undefined && "wui-feed-card--faced",
              slots.media !== undefined && "wui-feed-card--pictured",
              props.tint !== undefined && "wui-feed-card--tinted",
              slots.cover !== undefined && "wui-feed-card--covered",
              slots.media !== undefined && props.flushMedia && "wui-feed-card--flush",
              props.plain && "wui-feed-card--plain",
              feedCardVariants.density[props.density],
              attrs.class,
            ],
          },
          {
            "--wui-feed-card-ratio": props.mediaRatio,
            "--wui-feed-card-media": cssLength(props.mediaWidth),
            "--wui-feed-card-title-room": props.titleRoom,
            "--wui-feed-card-tint": props.tint,
            "--wui-feed-card-pad": spacingInset(props.padding),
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
            ? h(
                "a",
                {
                  ...partProps(controller.getLinkProps()),
                  class: ["wui-list-item__link", "wui-feed-card__title"],
                },
                [
                  slots.title !== undefined || props.title !== undefined
                    ? [
                        h(
                          "span",
                          addStyle(
                            {
                              ...partProps(controller.getTitleProps(props.headingLevel)),
                              class: [
                                "wui-feed-card__words",
                                props.titleLines !== undefined && "wui-lines",
                              ],
                            },
                            { "--wui-lines": props.titleLines },
                          ),
                          slots.title?.() ?? props.title,
                        ),
                        props.read
                          ? [
                              " ",
                              h(
                                "span",
                                { class: "wui-sr-only" },
                                stringsOf(env, "feedCard", feedCardStrings).read,
                              ),
                            ]
                          : null,
                      ]
                    : h(
                        "span",
                        { class: "wui-sr-only" },
                        stringsOf(env, "feedCard", feedCardStrings).open,
                      ),
                ],
              )
            : [
                controller.getElement() === "button"
                  ? h(
                      "button",
                      {
                        ...partProps(controller.getLinkProps()),
                        class: ["wui-list-item__link", "wui-feed-card__title"],
                      },
                      [
                        slots.title !== undefined || props.title !== undefined
                          ? [
                              h(
                                "span",
                                addStyle(
                                  {
                                    ...partProps(controller.getTitleProps(props.headingLevel)),
                                    class: [
                                      "wui-feed-card__words",
                                      props.titleLines !== undefined && "wui-lines",
                                    ],
                                  },
                                  { "--wui-lines": props.titleLines },
                                ),
                                slots.title?.() ?? props.title,
                              ),
                              props.read
                                ? [
                                    " ",
                                    h(
                                      "span",
                                      { class: "wui-sr-only" },
                                      stringsOf(env, "feedCard", feedCardStrings).read,
                                    ),
                                  ]
                                : null,
                            ]
                          : h(
                              "span",
                              { class: "wui-sr-only" },
                              stringsOf(env, "feedCard", feedCardStrings).open,
                            ),
                      ],
                    )
                  : [
                      slots.title !== undefined || props.title !== undefined
                        ? h("div", { class: ["wui-list-item__name", "wui-feed-card__title"] }, [
                            h(
                              "span",
                              addStyle(
                                {
                                  ...partProps(controller.getTitleProps(props.headingLevel)),
                                  class: [
                                    "wui-feed-card__words",
                                    props.titleLines !== undefined && "wui-lines",
                                  ],
                                },
                                { "--wui-lines": props.titleLines },
                              ),
                              slots.title?.() ?? props.title,
                            ),
                            props.read
                              ? [
                                  " ",
                                  h(
                                    "span",
                                    { class: "wui-sr-only" },
                                    stringsOf(env, "feedCard", feedCardStrings).read,
                                  ),
                                ]
                              : null,
                          ])
                        : null,
                    ],
              ],
          slots.avatar !== undefined
            ? h("div", { class: "wui-feed-card__avatar" }, slots.avatar?.())
            : null,
          slots.byline !== undefined ||
          props.author !== undefined ||
          props.source !== undefined ||
          props.time !== undefined
            ? h(
                "div",
                { class: "wui-feed-card__byline" },
                slots.byline?.() ?? [
                  props.author !== undefined
                    ? h("span", { class: "wui-feed-card__author" }, props.author)
                    : null,
                  props.source !== undefined
                    ? h("span", { class: "wui-feed-card__source" }, props.source)
                    : null,
                  props.time !== undefined
                    ? h("span", { class: "wui-feed-card__time" }, props.time)
                    : null,
                ],
              )
            : null,
          slots.text !== undefined || props.text !== undefined
            ? h(
                "div",
                addStyle(
                  {
                    ref: text,
                    class: [
                      "wui-feed-card__text",
                      props.textLines !== undefined && !controller.isTextOpen() && "wui-lines",
                      controller.hasFold() &&
                        !controller.isTextOpen() &&
                        "wui-feed-card__text--cut",
                    ],
                  },
                  { "--wui-lines": props.textLines },
                ),
                slots.text?.() ?? props.text,
              )
            : null,
          props.textLines !== undefined && controller.hasFold()
            ? h(
                "button",
                {
                  ...partProps(controller.getMoreProps()),
                  class: [
                    "wui-feed-card__more",
                    controller.isTextOpen() && "wui-feed-card__more--open",
                  ],
                },
                controller.getMoreLabel(),
              )
            : null,
          slots.media !== undefined
            ? h("div", { class: "wui-feed-card__media" }, slots.media?.())
            : null,
          slots.media !== undefined && props.mediaLabel !== undefined
            ? h("span", { class: "wui-feed-card__label" }, props.mediaLabel)
            : null,
          slots.media !== undefined && props.progress !== undefined
            ? h(
                "div",
                addStyle(
                  {
                    role: "progressbar",
                    "aria-label": stringsOf(env, "feedCard", feedCardStrings).progress,
                    "aria-valuenow": Math.round(Math.min(1, Math.max(0, props.progress)) * 100),
                    class: "wui-feed-card__progress",
                  },
                  {
                    "--wui-feed-card-progress":
                      Math.min(1, Math.max(0, props.progress)) * 100 === undefined
                        ? undefined
                        : `${Math.min(1, Math.max(0, props.progress)) * 100}%`,
                  },
                ),
              )
            : null,
          slots.facts !== undefined || props.facts !== undefined
            ? h("div", { class: "wui-feed-card__facts" }, slots.facts?.() ?? props.facts)
            : null,
          slots.actions !== undefined
            ? h("div", { class: "wui-feed-card__actions" }, slots.actions?.())
            : null,
          slots.default !== undefined
            ? h("div", { class: "wui-feed-card__content" }, slots.default?.())
            : null,
          slots.cover !== undefined
            ? h("div", { class: "wui-feed-card__cover" }, slots.cover?.())
            : null,
        ],
      );
    };
  },
});
