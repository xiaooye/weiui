// Generated from packages/core/src/blueprint/components/paged-text.ts by packages/vue/scripts/generate.ts: change the blueprint, not this file.
// @generated 98e4b8fb8d27cdff
import {
  createPagedTextController,
  type PagedTextController,
  type PagedTextLayout,
  pagedTextStrings,
  type TextChapter,
  type TextMark,
  type TextPlace,
  type TextPlaceReason,
  type TextPress,
  type TextProgress,
  type TextSelection,
  type TextSpan,
} from "@weiui/core";
import { defineComponent, Fragment, h, type PropType, ref, type SlotsType, type VNode } from "vue";
import { stringsOf, useConfig } from "../binding/config";
import { createContext } from "../binding/context";
import { useSync } from "../binding/page";
import { partProps } from "../binding/part-props";
import { SlotContent } from "../binding/slots";
import { type BindingOf, bindController, type WithMethods } from "../binding/use-core-controller";
import { whileOn } from "../binding/when";

export const PagedTextContext =
  /* @__PURE__ */ createContext<BindingOf<PagedTextController>>("PagedText");

const PagedTextComponent = /* @__PURE__ */ defineComponent({
  name: "WuiPagedText",
  inheritAttrs: false,
  props: {
    /** All chapters, in their order. */
    chapters: { type: Array as PropType<readonly TextChapter[]>, required: true },
    /** Where the reader begins. */
    defaultPlace: { type: Object as PropType<TextPlace> },
    /** Called with the place as the reader comes to rest at another. */
    onPlaceChange: {
      type: Function as PropType<(place: TextPlace, reason: TextPlaceReason) => void>,
    },
    /** Called along with it: how far that is. */
    onProgress: { type: Function as PropType<(progress: TextProgress) => void> },
    /** Called for a chapter that is near and has no `blocks` yet, once until it has. */
    onNeed: { type: Function as PropType<(chapter: string) => void> },
    /** A turn past the last page (1), or before the first (-1). */
    onPastEnd: { type: Function as PropType<(way: 1 | -1) => void> },
    layout: { type: String as PropType<PagedTextLayout>, default: "page" },
    /** The size of its letters, in pixels. */
    fontSize: Number,
    lineHeight: { type: Number, default: 1.75 },
    fontFamily: String,
    /** The most a line is long, in the width of a letter as wide as it is tall. */
    measure: { type: Number, default: 38 },
    /** The least room beside a page, in pixels. */
    margin: Number,
    /** Whether a paragraph begins two letters in. `auto`: where it is Chinese. */
    indent: { type: String as PropType<"auto" | "in" | "none">, default: "auto" },
    /** What a press at a side does: turn that way, or forward at both. */
    tapZones: { type: String as PropType<"sides" | "forward" | "off">, default: "sides" },
    /** In a scroll: how far down the view the line is that is read, 0 to 1. */
    line: { type: Number, default: 0 },
    /**
     * A press on the words, with their place. Answering `true` takes it over: nothing is turned.
     */
    onPress: {
      type: Function as PropType<(place: Required<TextPlace>, press: TextPress) => boolean>,
    },
    /** A press in the middle, or anywhere in a scroll. */
    onMiddle: { type: Function as PropType<(press: TextPress) => void> },
    marks: { type: Array as PropType<readonly TextMark[]> },
    /** A press on what is marked, with the mark's ID. */
    onMarkPress: { type: Function as PropType<(id: string) => void> },
    /** What a search found, and which of it the reader is at. */
    hits: { type: Array as PropType<readonly TextSpan[]> },
    hit: Number,
    /**
     * Has the text go on by itself, at so many signs a minute: a scroll moves evenly, pages turn.
     * It waits while the reader touches it, selects words or has a menu open, and stops at the
     * end.
     */
    pace: Number,
    /** The same in pixels a second, whatever the letters. */
    speed: Number,
    /** Has it wait for as long: while the reader's own settings are open. */
    paused: Boolean,
    /** What is read aloud now: the pages follow it, but for a while after the reader turned. */
    spoken: { type: Object as PropType<TextSpan> },
    label: String,
  },
  slots: Object as SlotsType<{
    default?: (scope: {
      block: NonNullable<
        NonNullable<
          NonNullable<readonly TextChapter[]> extends readonly (infer Each)[] ? Each : unknown
        > extends infer Each
          ? Each extends unknown
            ? "blocks" extends keyof Each
              ? Each["blocks"]
              : undefined
            : never
          : never
      > extends readonly (infer Each)[]
        ? Each
        : unknown;
    }) => VNode[];
    picture?: (scope: {
      block: NonNullable<
        NonNullable<
          NonNullable<readonly TextChapter[]> extends readonly (infer Each)[] ? Each : unknown
        > extends infer Each
          ? Each extends unknown
            ? "blocks" extends keyof Each
              ? Each["blocks"]
              : undefined
            : never
          : never
      > extends readonly (infer Each)[]
        ? Each
        : unknown;
    }) => VNode[];
    selection?: (scope: {
      selection: NonNullable<readonly TextSelection[]> extends readonly (infer Each)[]
        ? Each
        : unknown;
    }) => VNode[];
  }>,
  setup(props, { attrs, slots, expose }) {
    const env = useConfig();
    const element = ref<HTMLElement | null>(null);
    const binding = bindController(() =>
      createPagedTextController({
        chapters: () => props.chapters,
        defaultPlace: props.defaultPlace,
        get onPlaceChange() {
          return props.onPlaceChange;
        },
        get onProgress() {
          return props.onProgress;
        },
        get onNeed() {
          return props.onNeed;
        },
        get onPastEnd() {
          return props.onPastEnd;
        },
        layout: () => props.layout,
        fontSize: () => props.fontSize,
        lineHeight: () => props.lineHeight,
        fontFamily: () => props.fontFamily,
        measure: () => props.measure,
        margin: () => props.margin,
        indent: () => props.indent,
        tapZones: () => props.tapZones,
        line: () => props.line,
        get onPress() {
          return props.onPress;
        },
        get onMiddle() {
          return props.onMiddle;
        },
        marks: () => props.marks,
        get onMarkPress() {
          return props.onMarkPress;
        },
        hits: () => props.hits,
        hit: () => props.hit,
        pace: () => props.pace,
        speed: () => props.speed,
        paused: () => props.paused,
        spoken: () => props.spoken,
        label: () => props.label,
        locale: () => env().locale,
        strings: () => env().strings?.pagedText,
      }),
    );
    PagedTextContext.provide(binding);
    whileOn(
      () => true,
      () => binding.read().observe(element.value),
    );
    useSync(
      () => binding.read().getRevision(),
      () => binding.read().rendered(),
    );
    useSync(
      () => binding.read().getPacing(),
      () => binding.read().setPacing(),
    );
    useSync(
      () => binding.read().getPainted(),
      () => binding.read().paint(),
    );
    expose({
      turn: binding.controller.turn,
      goTo: binding.controller.goTo,
      goToShare: binding.controller.goToShare,
      getPlace: binding.controller.getPlace,
      getProgress: binding.controller.getProgress,
      clearSelection: binding.controller.clearSelection,
    });
    return () => {
      const controller = binding.read();
      return h(
        "div",
        {
          ...partProps(controller.getRootProps(), attrs),
          ref: element,
          class: ["wui-paged-text", "wui-fills", attrs.class],
        },
        [
          h("div", { ...partProps(controller.getStageProps()), class: "wui-paged-text__stage" }, [
            h(
              "span",
              {
                "aria-hidden": "true",
                "data-wui-component": "paged-text",
                "data-part": "probe",
                class: "wui-paged-text__probe",
              },
              "国Ag",
            ),
            h(
              "div",
              { ...partProps(controller.getTrackProps()), class: "wui-paged-text__track" },
              controller.getChapters().map((chapter) =>
                h(Fragment, { key: chapter?.id }, [
                  h(
                    "section",
                    {
                      ...partProps(controller.getChapterProps(chapter)),
                      class: "wui-paged-text__chapter",
                    },
                    [
                      h("div", {
                        ...partProps(controller.getLayerProps()),
                        class: "wui-paged-text__layer",
                      }),
                      h(
                        "div",
                        {
                          ...partProps(controller.getContentProps(chapter)),
                          class: "wui-paged-text__content",
                        },
                        [
                          controller.isTitled(chapter)
                            ? h("h2", { class: "wui-paged-text__title" }, chapter?.title)
                            : null,
                          chapter?.blocks !== undefined
                            ? (chapter?.blocks ?? []).map((block) =>
                                h(Fragment, { key: block?.id }, [
                                  block?.kind === "heading"
                                    ? h(
                                        "h3",
                                        {
                                          ...partProps(controller.getBlockProps(block)),
                                          class: "wui-paged-text__block",
                                        },
                                        [
                                          slots.default !== undefined
                                            ? h(SlotContent, {
                                                render: slots.default,
                                                block: block,
                                              })
                                            : block?.text,
                                        ],
                                      )
                                    : [
                                        block?.kind === "title"
                                          ? h(
                                              "h2",
                                              {
                                                ...partProps(controller.getBlockProps(block)),
                                                class: [
                                                  "wui-paged-text__block",
                                                  "wui-paged-text__title",
                                                ],
                                              },
                                              [
                                                slots.default !== undefined
                                                  ? h(SlotContent, {
                                                      render: slots.default,
                                                      block: block,
                                                    })
                                                  : block?.text,
                                              ],
                                            )
                                          : [
                                              block?.kind === "quote"
                                                ? h(
                                                    "blockquote",
                                                    {
                                                      ...partProps(controller.getBlockProps(block)),
                                                      class: "wui-paged-text__block",
                                                    },
                                                    [
                                                      slots.default !== undefined
                                                        ? h(SlotContent, {
                                                            render: slots.default,
                                                            block: block,
                                                          })
                                                        : block?.text,
                                                    ],
                                                  )
                                                : [
                                                    block?.kind === "line"
                                                      ? h("hr", {
                                                          ...partProps(
                                                            controller.getBlockProps(block),
                                                          ),
                                                          class: "wui-paged-text__block",
                                                        })
                                                      : [
                                                          block?.kind === "picture"
                                                            ? h(
                                                                "figure",
                                                                {
                                                                  ...partProps(
                                                                    controller.getBlockProps(block),
                                                                  ),
                                                                  class: "wui-paged-text__block",
                                                                },
                                                                [
                                                                  slots.picture !== undefined
                                                                    ? slots.picture?.({
                                                                        block: block,
                                                                      })
                                                                    : h("img", {
                                                                        ...partProps(
                                                                          controller.getPictureProps(
                                                                            block,
                                                                          ),
                                                                        ),
                                                                        class:
                                                                          "wui-paged-text__picture",
                                                                      }),
                                                                  block?.text !== undefined
                                                                    ? h(
                                                                        "figcaption",
                                                                        {
                                                                          class:
                                                                            "wui-paged-text__caption",
                                                                        },
                                                                        block?.text,
                                                                      )
                                                                    : null,
                                                                ],
                                                              )
                                                            : h(
                                                                "p",
                                                                {
                                                                  ...partProps(
                                                                    controller.getBlockProps(block),
                                                                  ),
                                                                  class: "wui-paged-text__block",
                                                                },
                                                                [
                                                                  slots.default !== undefined
                                                                    ? h(SlotContent, {
                                                                        render: slots.default,
                                                                        block: block,
                                                                      })
                                                                    : block?.text,
                                                                ],
                                                              ),
                                                        ],
                                                  ],
                                            ],
                                      ],
                                ]),
                              )
                            : [
                                chapter?.failed
                                  ? h(
                                      "button",
                                      {
                                        ...partProps(controller.getRetryProps(chapter)),
                                        class: "wui-paged-text__retry",
                                      },
                                      stringsOf(env, "pagedText", pagedTextStrings).retry,
                                    )
                                  : h(
                                      "p",
                                      { role: "status", class: "wui-paged-text__loading" },
                                      controller.getLoadingText(),
                                    ),
                              ],
                        ],
                      ),
                    ],
                  ),
                ]),
              ),
            ),
          ]),
          slots.selection !== undefined
            ? controller.getSelection().map((selected) =>
                h(Fragment, { key: "selection" }, [
                  h(
                    "div",
                    {
                      ...partProps(controller.getSelectionProps(selected)),
                      class: "wui-paged-text__selection",
                    },
                    slots.selection?.({ selection: selected }),
                  ),
                ]),
              )
            : null,
        ],
      );
    };
  },
});

/**
 * A long text to read, a chapter at a time, as pages, as two side by side or as one scroll. The
 * place of the reader is kept through every change of its letters or its size.
 */
export const PagedText = PagedTextComponent as unknown as WithMethods<
  typeof PagedTextComponent,
  Pick<
    PagedTextController,
    "turn" | "goTo" | "goToShare" | "getPlace" | "getProgress" | "clearSelection"
  >
>;
