// Generated from packages/core/src/blueprint/components/poster-card.ts by packages/vue/scripts/generate.ts: change the blueprint, not this file.
// @generated 5c71a3335170316a
import {
  createFeedCardController,
  type FeedCardController,
  feedCardStrings,
  listItemStrings,
  nameHueOf,
  readDirection,
  watchStills,
} from "@weiui/core";
import { defineComponent, h, type PropType, ref, type SlotsType, type VNode } from "vue";
import { stringsOf, useConfig } from "../binding/config";
import { createContext } from "../binding/context";
import { addStyle, partProps, useListens } from "../binding/part-props";
import { type BindingOf, bindController } from "../binding/use-core-controller";
import { whileOn } from "../binding/when";

export const PosterCardContext =
  /* @__PURE__ */ createContext<BindingOf<FeedCardController>>("PosterCard");

/**
 * An upright cover that fills its frame, or one drawn from its title, with the title on or below
 * it. A press anywhere on it is that of its title; one on the cover can be the `action`'s.
 */
export const PosterCard = /* @__PURE__ */ defineComponent({
  name: "WuiPosterCard",
  inheritAttrs: false,
  props: {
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
    /** What it is; the `title` slot can stand in for it. The drawn cover shows it. */
    title: String,
    /** The most lines the title takes. */
    titleLines: { type: Number, default: 2 },
    /** The lines kept for the title, whether it takes them: covers beside each other end level. */
    titleRoom: Number,
    /**
     * Its `action` is always seen, not only under a pointer or with the focus: a touch screen
     * then says what a press on the cover does.
     */
    showAction: Boolean,
    /** Whether it was opened before: its title is fainter. */
    read: Boolean,
    /** Its cover rises a little under a pointer. */
    lift: Boolean,
    /** Where the title stands: below the cover, or on its lower end. */
    titleAt: { type: String as PropType<"below" | "on">, default: "below" },
    /** One line of small text under the title. */
    description: String,
    /** The shape of the cover, width by height. Default: "2 / 3". */
    ratio: { type: [Number, String] as PropType<string | number> },
    /** A mark at the cover's corner. */
    badge: String,
    /** How far along it is, 0 to 1. */
    progress: Number,
  },
  emits: { select: () => true },
  slots: Object as SlotsType<{
    title?: () => VNode[];
    picture?: () => VNode[];
    stills?: () => VNode[];
    badge?: () => VNode[];
    action?: () => VNode[];
    controls?: () => VNode[];
    aside?: () => VNode[];
    default?: () => VNode[];
    trailing?: () => VNode[];
  }>,
  setup(props, { attrs, emit, slots }) {
    const listens = useListens();
    const env = useConfig();
    const element = ref<HTMLElement | null>(null);
    const stills = ref<HTMLElement | null>(null);
    const binding = bindController(() =>
      createFeedCardController({
        disabled: () => props.disabled,
        href: () => props.href,
        external: () => props.external,
        onSelect: listens("select") ? () => emit("select") : undefined,
        selected: () => props.selected,
        current: () => props.current,
        direction: readDirection,
        locale: () => env().locale,
        strings: () => env().strings?.feedCard,
      }),
    );
    PosterCardContext.provide(binding);
    whileOn(
      () => slots.stills !== undefined,
      () => watchStills(stills.value, element.value),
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
            ...partProps(controller.getRootProps(), attrs),
            ref: element,
            class: [
              "wui-list-item",
              "wui-poster-card",
              (props.href !== undefined || listens("select")) && "wui-list-item--pressable",
              props.current && "wui-list-item--current",
              props.read && "wui-list-item--read",
              props.lift && "wui-poster-card--lift",
              props.titleAt === "on" && "wui-poster-card--on",
              slots.picture !== undefined && "wui-poster-card--pictured",
              slots.stills !== undefined && "wui-poster-card--stills",
              props.showAction && "wui-poster-card--acting",
              attrs.class,
            ],
          },
          {
            "--wui-poster-card-ratio": props.ratio,
            "--wui-poster-card-title-room": props.titleRoom,
            "--wui-poster-card-hue": nameHueOf(props.title ?? ""),
          },
        ),
        [
          controller.getElement() === "a"
            ? h(
                "a",
                {
                  ...partProps(controller.getLinkProps()),
                  class: ["wui-list-item__link", "wui-poster-card__title"],
                },
                [
                  h(
                    "span",
                    addStyle({ class: "wui-lines" }, { "--wui-lines": props.titleLines }),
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
            : [
                controller.getElement() === "button"
                  ? h(
                      "button",
                      {
                        ...partProps(controller.getLinkProps()),
                        class: ["wui-list-item__link", "wui-poster-card__title"],
                      },
                      [
                        h(
                          "span",
                          addStyle({ class: "wui-lines" }, { "--wui-lines": props.titleLines }),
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
                  : h("div", { class: ["wui-list-item__name", "wui-poster-card__title"] }, [
                      h(
                        "span",
                        addStyle({ class: "wui-lines" }, { "--wui-lines": props.titleLines }),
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
          h("div", { "aria-hidden": "true", class: "wui-poster-card__drawn" }, props.title),
          slots.picture !== undefined
            ? h("div", { class: "wui-poster-card__picture" }, slots.picture?.())
            : null,
          slots.stills !== undefined
            ? h(
                "div",
                { tabIndex: -1, ref: stills, class: "wui-poster-card__stills" },
                slots.stills?.(),
              )
            : null,
          slots.badge !== undefined || props.badge !== undefined
            ? h("div", { class: "wui-poster-card__badge" }, slots.badge?.() ?? props.badge)
            : null,
          props.progress !== undefined
            ? h(
                "div",
                addStyle(
                  {
                    role: "progressbar",
                    "aria-label": stringsOf(env, "feedCard", feedCardStrings).progress,
                    "aria-valuenow": Math.round(Math.min(1, Math.max(0, props.progress)) * 100),
                    class: "wui-poster-card__progress",
                  },
                  {
                    "--wui-poster-card-progress":
                      Math.min(1, Math.max(0, props.progress)) * 100 === undefined
                        ? undefined
                        : `${Math.min(1, Math.max(0, props.progress)) * 100}%`,
                  },
                ),
              )
            : null,
          slots.action !== undefined
            ? h("div", { class: "wui-poster-card__action" }, slots.action?.())
            : null,
          slots.controls !== undefined
            ? h("div", { class: "wui-poster-card__controls" }, slots.controls?.())
            : null,
          slots.aside !== undefined
            ? h("div", { class: "wui-poster-card__aside" }, slots.aside?.())
            : null,
          slots.default !== undefined
            ? h("div", { class: "wui-poster-card__lines" }, slots.default?.())
            : null,
          props.description !== undefined
            ? h("div", { class: "wui-poster-card__description" }, props.description)
            : null,
          slots.trailing !== undefined
            ? h("div", { class: "wui-poster-card__trailing" }, slots.trailing?.())
            : null,
        ],
      );
    };
  },
});
