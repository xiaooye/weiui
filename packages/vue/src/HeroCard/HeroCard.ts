// Generated from packages/core/src/blueprint/components/hero-card.ts by packages/vue/scripts/generate.ts: change the blueprint, not this file.
// @generated 96b65a545d2d7d8f
import { cssLength, feedCardStrings, semanticPart } from "@weiui/core";
import { defineComponent, h, type PropType, type SlotsType, type VNode } from "vue";
import { stringsOf, useConfig } from "../binding/config";
import { addStyle } from "../binding/part-props";

/**
 * The card a page opens with: a picture as its ground, a large title, a few words, how far along
 * it is, and up to three things to do.
 */
export const HeroCard = /* @__PURE__ */ defineComponent({
  name: "WuiHeroCard",
  inheritAttrs: false,
  props: {
    /** Its heading; the `title` slot can stand in for it. */
    title: String,
    /** The heading's level in the page's outline. */
    headingLevel: { type: Number as PropType<1 | 2 | 3 | 4 | 5 | 6>, default: 2 },
    /** A few words over the title: what kind it is. */
    eyebrow: String,
    /** The words under the title, three lines of them. */
    description: String,
    /** How far along it is, 0 to 1. */
    progress: Number,
    /** How far along it is in words ("12 minutes left"), read and shown. */
    progressLabel: String,
    /**
     * `lg` keeps a height of its own for its picture, by the window's. `md` is as tall as its
     * words, with `leading` beside them in a narrow card too.
     */
    size: { type: String as PropType<"md" | "lg">, default: "lg" },
    /** How wide `leading` is; a number is pixels. Default: by the card's width. */
    leadingWidth: { type: [Number, String] as PropType<string | number> },
    /**
     * Its picture is a ground of colour and no more: blurred, for a cover shown whole in
     * `leading`.
     */
    soft: Boolean,
    /** Without a picture: the color of its ground. */
    tint: String,
  },
  slots: Object as SlotsType<{
    picture?: () => VNode[];
    corner?: () => VNode[];
    leading?: () => VNode[];
    end?: () => VNode[];
    eyebrow?: () => VNode[];
    title?: () => VNode[];
    logo?: () => VNode[];
    description?: () => VNode[];
    actions?: () => VNode[];
    default?: () => VNode[];
  }>,
  setup(props, { attrs, slots }) {
    const env = useConfig();
    return () => {
      return h(
        "section",
        addStyle(
          {
            ...semanticPart("hero-card", "root"),
            ...attrs,
            class: [
              "wui-hero-card",
              (slots.picture !== undefined || props.tint !== undefined) && "dark",
              slots.picture !== undefined && "wui-hero-card--pictured",
              slots.picture !== undefined && props.soft && "wui-hero-card--soft",
              slots.leading !== undefined && "wui-hero-card--led",
              slots.end !== undefined && "wui-hero-card--ended",
              !(slots.picture !== undefined || props.tint !== undefined) && "wui-hero-card--plain",
              props.size !== undefined && `wui-hero-card--${props.size}`,
              attrs.class,
            ],
          },
          {
            "--wui-hero-card-tint": props.tint,
            "--wui-hero-card-leading": cssLength(props.leadingWidth),
          },
        ),
        [
          slots.picture !== undefined
            ? h("div", { class: "wui-hero-card__picture" }, slots.picture?.())
            : null,
          slots.corner !== undefined
            ? h("div", { class: "wui-hero-card__corner" }, slots.corner?.())
            : null,
          slots.leading !== undefined
            ? h("div", { class: "wui-hero-card__leading" }, slots.leading?.())
            : null,
          slots.end !== undefined ? h("div", { class: "wui-hero-card__end" }, slots.end?.()) : null,
          slots.eyebrow !== undefined || props.eyebrow !== undefined
            ? h("div", { class: "wui-hero-card__eyebrow" }, slots.eyebrow?.() ?? props.eyebrow)
            : null,
          h(
            `h${props.headingLevel}`,
            { class: ["wui-hero-card__title", slots.logo !== undefined && "wui-sr-only"] },
            slots.title?.() ?? props.title,
          ),
          slots.logo !== undefined
            ? h("div", { class: "wui-hero-card__logo" }, slots.logo?.())
            : null,
          slots.description !== undefined || props.description !== undefined
            ? h(
                "div",
                { class: "wui-hero-card__description" },
                slots.description?.() ?? props.description,
              )
            : null,
          props.progress !== undefined
            ? h(
                "div",
                addStyle(
                  {
                    role: "progressbar",
                    "aria-label": stringsOf(env, "feedCard", feedCardStrings).progress,
                    "aria-valuenow": Math.round(Math.min(1, Math.max(0, props.progress)) * 100),
                    "aria-valuetext": props.progressLabel,
                    class: "wui-hero-card__progress",
                  },
                  {
                    "--wui-hero-card-progress":
                      Math.min(1, Math.max(0, props.progress)) * 100 === undefined
                        ? undefined
                        : `${Math.min(1, Math.max(0, props.progress)) * 100}%`,
                  },
                ),
                props.progressLabel,
              )
            : null,
          slots.actions !== undefined
            ? h("div", { class: "wui-hero-card__actions" }, slots.actions?.())
            : null,
          slots.default !== undefined
            ? h("div", { class: "wui-hero-card__content" }, slots.default?.())
            : null,
        ],
      );
    };
  },
});
