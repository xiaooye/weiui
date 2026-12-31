// Generated from packages/core/src/blueprint/components/media-bar.ts by packages/vue/scripts/generate.ts: change the blueprint, not this file.
// @generated 7949622f815e9b9d
import { createMediaBarController, type MediaBarController, readDirection } from "@weiui/core";
import { defineComponent, h, type PropType, ref, type SlotsType, type VNode } from "vue";
import { useConfig } from "../binding/config";
import { createContext } from "../binding/context";
import { useSync } from "../binding/page";
import { addStyle, partProps, useListens, withListener, without } from "../binding/part-props";
import { type BindingOf, bindController } from "../binding/use-core-controller";
import { whileOn } from "../binding/when";
import { Slider } from "../Slider/Slider";

export const MediaBarContext =
  /* @__PURE__ */ createContext<BindingOf<MediaBarController>>("MediaBar");

/**
 * What plays, at the foot of an application, in an AppShellDock or anywhere. `onOpen` answers a
 * press on it, `onPrevious` and `onNext` a swipe sideways; give buttons for them too, since not
 * everyone can swipe.
 */
export const MediaBar = /* @__PURE__ */ defineComponent({
  name: "WuiMediaBar",
  inheritAttrs: false,
  props: {
    /** Where it was, in seconds, as it last started, stopped or jumped. It goes on by itself. */
    position: Number,
    /** How long it is, in seconds. */
    duration: Number,
    /** How fast it goes: 1 while it plays, 0 while it stands. */
    rate: { type: Number, default: 0 },
    /**
     * Which one plays: with another the clock is set anew, though it begins where the last one
     * did.
     */
    trackKey: { type: [Number, String] as PropType<string | number> },
    /** A time on its line as a screen reader says it: "1 minute 24 of 3 minutes 58". */
    formatValueText: { type: Function as PropType<(seconds: number) => string> },
    /** What plays. */
    title: String,
    /** Whose it is: a fainter line under it. */
    description: String,
    /** What a press on it does, read after its name ("open the player"). */
    openLabel: String,
    /** How wide its cover is, in pixels. */
    coverSize: { type: Number, default: 40 },
    /** How much has gone by and how long it is, where there is room. */
    showTime: Boolean,
  },
  emits: {
    open: () => true,
    previous: () => true,
    next: () => true,
    seek: (_seconds: number) => true,
  },
  slots: Object as SlotsType<{
    cover?: () => VNode[];
    title?: () => VNode[];
    description?: () => VNode[];
    aside?: () => VNode[];
    middle?: () => VNode[];
    default?: () => VNode[];
  }>,
  setup(props, { attrs, emit, slots }) {
    const listens = useListens();
    const env = useConfig();
    const words = ref<HTMLElement | null>(null);
    const time = ref<HTMLElement | null>(null);
    const binding = bindController(() =>
      createMediaBarController({
        position: () => props.position,
        duration: () => props.duration,
        rate: () => props.rate,
        trackKey: () => props.trackKey,
        get formatValueText() {
          return props.formatValueText;
        },
        onPrevious: listens("previous") ? () => emit("previous") : undefined,
        onNext: listens("next") ? () => emit("next") : undefined,
        onSeek: (seconds: number) => emit("seek", seconds),
        direction: readDirection,
        locale: () => env().locale,
        strings: () => env().strings?.mediaBar,
      }),
    );
    MediaBarContext.provide(binding);
    whileOn(
      () => true,
      () => binding.read().holdSwipe(words.value),
    );
    useSync(
      () => (props.showTime ? binding.read().getRules() : undefined),
      () => binding.read().holdTime(time.value),
    );
    return () => {
      const controller = binding.read();
      return h(
        "div",
        addStyle(
          {
            ...partProps(controller.getRootProps(), {
              "aria-label": attrs["aria-label"] as string | undefined,
              ...without(attrs, ["aria-label"]),
            }),
            class: [
              "wui-media-bar",
              slots.middle !== undefined && "wui-media-bar--middle",
              attrs.class,
            ],
          },
          { "--wui-media-bar-cover": props.coverSize },
        ),
        [
          h("div", { ref: words, class: "wui-media-bar__words" }, [
            slots.cover !== undefined
              ? h("div", { class: "wui-media-bar__cover" }, slots.cover?.())
              : null,
            listens("open")
              ? h(
                  "button",
                  {
                    ...withListener({ type: "button" }, "onClick", (event: Event) => {
                      if (event.defaultPrevented) return;
                      emit("open");
                    }),
                    class: "wui-media-bar__open",
                  },
                  [
                    h("span", { class: "wui-media-bar__title" }, slots.title?.() ?? props.title),
                    slots.description !== undefined || props.description !== undefined
                      ? h(
                          "span",
                          { class: "wui-media-bar__description" },
                          slots.description?.() ?? props.description,
                        )
                      : null,
                    props.openLabel !== undefined
                      ? h("span", { class: "wui-sr-only" }, props.openLabel)
                      : null,
                  ],
                )
              : h("div", { class: "wui-media-bar__open" }, [
                  h("span", { class: "wui-media-bar__title" }, slots.title?.() ?? props.title),
                  slots.description !== undefined || props.description !== undefined
                    ? h(
                        "span",
                        { class: "wui-media-bar__description" },
                        slots.description?.() ?? props.description,
                      )
                    : null,
                ]),
            slots.aside !== undefined
              ? h("div", { "data-part": "actions", class: "wui-media-bar__aside" }, slots.aside?.())
              : null,
          ]),
          slots.middle !== undefined
            ? h("div", { "data-part": "actions", class: "wui-media-bar__middle" }, slots.middle?.())
            : null,
          props.showTime || slots.default !== undefined
            ? h("div", { class: "wui-media-bar__end" }, [
                props.showTime
                  ? h("div", { class: "wui-media-bar__time" }, [
                      h("span", { ref: time }),
                      h("span", { "aria-hidden": "true" }, "/"),
                      h("span", null, controller.getDurationText()),
                    ])
                  : null,
                slots.default !== undefined
                  ? h(
                      "div",
                      { "data-part": "actions", class: "wui-media-bar__actions" },
                      slots.default?.(),
                    )
                  : null,
              ])
            : null,
          props.duration !== undefined
            ? h(
                "div",
                { class: "wui-media-bar__line" },
                h(Slider, {
                  variant: "line",
                  label: controller.getProgressLabel(),
                  modelValue: props.position ?? 0,
                  max: props.duration,
                  rate: props.rate ?? 0,
                  readOnly: !listens("seek"),
                  trackKey: props.trackKey,
                  formatValueText: controller.formatValueText,
                  formatHint: controller.formatTime,
                  showTooltip: listens("seek"),
                  onValueCommit: controller.seek,
                }),
              )
            : null,
        ],
      );
    };
  },
});
