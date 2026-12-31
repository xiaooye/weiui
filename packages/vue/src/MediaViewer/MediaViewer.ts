// Generated from packages/core/src/blueprint/components/media-viewer.ts by packages/vue/scripts/generate.ts: change the blueprint, not this file.
// @generated db2c4b57c9925299
import {
  createMediaViewerController,
  cssLength,
  type MediaViewerController,
  type MediaViewerItem,
  type MediaViewerLayout,
  type MediaViewerPanes,
  type ViewerPage,
  type ViewerPlace,
  type ViewerPlaceNow,
} from "@weiui/core";
import { defineComponent, Fragment, h, type PropType, ref, type SlotsType, type VNode } from "vue";
import { useConfig } from "../binding/config";
import { createContext } from "../binding/context";
import { glyph } from "../binding/glyphs";
import { useSync } from "../binding/page";
import { addStyle, partProps, useListens } from "../binding/part-props";
import { SlotContent } from "../binding/slots";
import { type BindingOf, bindController, type WithMethods } from "../binding/use-core-controller";
import { whileOn } from "../binding/when";

export const MediaViewerContext =
  /* @__PURE__ */ createContext<BindingOf<MediaViewerController>>("MediaViewer");

const MediaViewerComponent = /* @__PURE__ */ defineComponent({
  name: "WuiMediaViewer",
  inheritAttrs: false,
  props: {
    items: { type: Array as PropType<readonly MediaViewerItem[]>, required: true },
    /**
     * The owner's at, while it holds one: shown as given, and changes are only reported.
     * `v-model:at`.
     */
    at: Number,
    /** The picture shown at first, by its place. */
    defaultAt: { type: Number, default: 0 },
    layout: { type: String as PropType<MediaViewerLayout>, default: "single" },
    /** Whether it is read from right to left: the next picture is at the left. */
    rtl: { type: Boolean, default: false },
    /** In a spread, whether the first picture stands alone, as a cover does. */
    coverAlone: { type: Boolean, default: false },
    /** Has `single` pages read in parts, in the order of reading, each as large as fits. */
    panes: { type: String as PropType<MediaViewerPanes> },
    /**
     * The owner's scale, while it holds one: shown as given, and changes are only reported.
     * `v-model:scale`.
     */
    scale: Number,
    /** How wide a strip is against its column, 0.5 to 4. */
    defaultScale: { type: Number, default: 1 },
    /**
     * How far a press at a side scrolls a strip, as a share of the view: 0.5 for half a screen.
     * Where it is given, Page Up, Page Down and Space go as far.
     */
    stripStep: { type: Number, default: 0.85 },
    /**
     * Has a strip go on by itself, at so many pixels a second. It waits while the reader touches
     * it, has a menu or the grid open, and stops at the end.
     */
    stripSpeed: Number,
    /** Has the strip and the slideshow wait for as long. */
    paused: Boolean,
    /**
     * The owner's overview, while it holds one: shown as given, and changes are only reported.
     * `v-model:overview`.
     */
    overview: { type: Boolean, default: undefined },
    /** Whether the grid of all pictures shows. */
    defaultOverview: Boolean,
    /** How many pictures or spreads on either side are loaded ahead; 0 for none. */
    preload: { type: Number, default: 1 },
    /**
     * The owner's playing, while it holds one: shown as given, and changes are only reported.
     * `v-model:playing`.
     */
    playing: { type: Boolean, default: undefined },
    /** Whether it goes on by itself. */
    defaultPlaying: Boolean,
    /** How long a picture shows then, in milliseconds. */
    interval: { type: Number, default: 5000 },
    /**
     * The owner's chrome, while it holds one: shown as given, and changes are only reported.
     * `v-model:chrome`.
     */
    chrome: { type: Boolean, default: undefined },
    /** Whether what lies over the pictures shows. */
    defaultChrome: { type: Boolean, default: true },
    /**
     * Has that go by itself: so many milliseconds after the last move or key, and while a picture
     * is larger. It comes back with the mouse, a key or a press.
     */
    chromeDelay: Number,
    /** The pictures that stand alone in a spread, by their IDs: those after them pair anew. */
    apart: { type: Array as PropType<readonly string[]> },
    /** Where the reader begins: over `defaultAt`. */
    defaultPlace: { type: Object as PropType<ViewerPlace> },
    /** Called with the place as the reader comes to rest at another. */
    onPlaceChange: { type: Function as PropType<(place: ViewerPlaceNow) => void> },
    /** Whether a press near a side turns, and only one in the middle shows or hides the bars. */
    tapSides: Boolean,
    /**
     * A single press on the pictures, at a share of the width and the height. Answering `true`
     * takes it over.
     */
    onTap: { type: Function as PropType<(x: number, y: number) => boolean> },
    /**
     * Has a press answered at once: a second one right after it is a press of its own, and makes
     * nothing larger. For who goes on by pressing.
     */
    quickTap: Boolean,
    /** The picture became larger than its place, or fits it again. */
    onLargeChange: { type: Function as PropType<(large: boolean) => void> },
    /** A turn past the last picture (1), or before the first (-1): another chapter. */
    onPastEnd: { type: Function as PropType<(way: 1 | -1) => void> },
    /** The element a picture was opened from, which it comes out of and goes back into. */
    origin: { type: Function as PropType<(item: MediaViewerItem, index: number) => unknown> },
    /** What it is, for a screen reader. */
    label: String,
    /**
     * Has a soft blur of the picture itself (its `thumbnail`) behind it, in place of the dark.
     * The `ground` slot can stand in for what is blurred.
     */
    ambient: Boolean,
    /**
     * On a large screen the picture stands between what lies over it, with room for that; one
     * made larger still has all of it.
     */
    framed: Boolean,
    /** The room between the pictures of a strip; a number is pixels. */
    stripGap: { type: [Number, String] as PropType<string | number> },
    /**
     * The room over the first picture of a strip, for the bar above; a number is pixels. Default:
     * none, and with `framed` as tall as that bar.
     */
    stripStart: { type: [Number, String] as PropType<string | number> },
    /**
     * The room under the last picture of a strip, for the bar below; a number is pixels. Default:
     * 80, and with `framed` as tall as that bar.
     */
    stripEnd: { type: [Number, String] as PropType<string | number> },
    /**
     * Shows a rail of small pictures, the one that is looked at in its middle: a finger or the
     * wheel goes along all of them.
     */
    rail: Boolean,
    /** Shows a line to go along all pictures on, for more than a few. */
    scrubber: Boolean,
    /** Shows the button that opens the grid of all pictures. */
    pages: Boolean,
    /** Shows the button that has it go on by itself. */
    slideshow: Boolean,
  },
  emits: {
    "update:at": (_value: number) => true,
    "update:scale": (_value: number) => true,
    "update:overview": (_value: boolean) => true,
    "update:playing": (_value: boolean) => true,
    "update:chrome": (_value: boolean) => true,
    close: () => true,
  },
  slots: Object as SlotsType<{
    ground?: (scope: {
      item: NonNullable<
        NonNullable<readonly ViewerPage[]> extends readonly (infer Each)[] ? Each : unknown
      > extends infer Each
        ? Each extends unknown
          ? "item" extends keyof Each
            ? Each["item"]
            : undefined
          : never
        : never;
      index: NonNullable<
        NonNullable<readonly ViewerPage[]> extends readonly (infer Each)[] ? Each : unknown
      > extends infer Each
        ? Each extends unknown
          ? "index" extends keyof Each
            ? Each["index"]
            : undefined
          : never
        : never;
    }) => VNode[];
    default?: (scope: {
      item: NonNullable<
        NonNullable<readonly ViewerPage[]> extends readonly (infer Each)[] ? Each : unknown
      > extends infer Each
        ? Each extends unknown
          ? "item" extends keyof Each
            ? Each["item"]
            : undefined
          : never
        : never;
      index: NonNullable<
        NonNullable<readonly ViewerPage[]> extends readonly (infer Each)[] ? Each : unknown
      > extends infer Each
        ? Each extends unknown
          ? "index" extends keyof Each
            ? Each["index"]
            : undefined
          : never
        : never;
    }) => VNode[];
    overlay?: (scope: {
      item: NonNullable<
        NonNullable<readonly ViewerPage[]> extends readonly (infer Each)[] ? Each : unknown
      > extends infer Each
        ? Each extends unknown
          ? "item" extends keyof Each
            ? Each["item"]
            : undefined
          : never
        : never;
      index: NonNullable<
        NonNullable<readonly ViewerPage[]> extends readonly (infer Each)[] ? Each : unknown
      > extends infer Each
        ? Each extends unknown
          ? "index" extends keyof Each
            ? Each["index"]
            : undefined
          : never
        : never;
    }) => VNode[];
    top?: (scope: {
      item: NonNullable<
        NonNullable<readonly ViewerPage[]> extends readonly (infer Each)[] ? Each : unknown
      > extends infer Each
        ? Each extends unknown
          ? "item" extends keyof Each
            ? Each["item"]
            : undefined
          : never
        : never;
      index: NonNullable<
        NonNullable<readonly ViewerPage[]> extends readonly (infer Each)[] ? Each : unknown
      > extends infer Each
        ? Each extends unknown
          ? "index" extends keyof Each
            ? Each["index"]
            : undefined
          : never
        : never;
      pane: number;
      panes: number;
    }) => VNode[];
    count?: (scope: {
      item: NonNullable<
        NonNullable<readonly ViewerPage[]> extends readonly (infer Each)[] ? Each : unknown
      > extends infer Each
        ? Each extends unknown
          ? "item" extends keyof Each
            ? Each["item"]
            : undefined
          : never
        : never;
      index: NonNullable<
        NonNullable<readonly ViewerPage[]> extends readonly (infer Each)[] ? Each : unknown
      > extends infer Each
        ? Each extends unknown
          ? "index" extends keyof Each
            ? Each["index"]
            : undefined
          : never
        : never;
      pane: number;
      panes: number;
    }) => VNode[];
    actions?: (scope: {
      item: NonNullable<
        NonNullable<readonly ViewerPage[]> extends readonly (infer Each)[] ? Each : unknown
      > extends infer Each
        ? Each extends unknown
          ? "item" extends keyof Each
            ? Each["item"]
            : undefined
          : never
        : never;
      index: NonNullable<
        NonNullable<readonly ViewerPage[]> extends readonly (infer Each)[] ? Each : unknown
      > extends infer Each
        ? Each extends unknown
          ? "index" extends keyof Each
            ? Each["index"]
            : undefined
          : never
        : never;
    }) => VNode[];
    bottom?: (scope: {
      item: NonNullable<
        NonNullable<readonly ViewerPage[]> extends readonly (infer Each)[] ? Each : unknown
      > extends infer Each
        ? Each extends unknown
          ? "item" extends keyof Each
            ? Each["item"]
            : undefined
          : never
        : never;
      index: NonNullable<
        NonNullable<readonly ViewerPage[]> extends readonly (infer Each)[] ? Each : unknown
      > extends infer Each
        ? Each extends unknown
          ? "index" extends keyof Each
            ? Each["index"]
            : undefined
          : never
        : never;
      pane: number;
      panes: number;
    }) => VNode[];
    caption?: (scope: {
      item: NonNullable<
        NonNullable<readonly ViewerPage[]> extends readonly (infer Each)[] ? Each : unknown
      > extends infer Each
        ? Each extends unknown
          ? "item" extends keyof Each
            ? Each["item"]
            : undefined
          : never
        : never;
      index: NonNullable<
        NonNullable<readonly ViewerPage[]> extends readonly (infer Each)[] ? Each : unknown
      > extends infer Each
        ? Each extends unknown
          ? "index" extends keyof Each
            ? Each["index"]
            : undefined
          : never
        : never;
    }) => VNode[];
    thumb?: (scope: {
      item: NonNullable<
        NonNullable<readonly ViewerPage[]> extends readonly (infer Each)[] ? Each : unknown
      > extends infer Each
        ? Each extends unknown
          ? "item" extends keyof Each
            ? Each["item"]
            : undefined
          : never
        : never;
      index: NonNullable<
        NonNullable<readonly ViewerPage[]> extends readonly (infer Each)[] ? Each : unknown
      > extends infer Each
        ? Each extends unknown
          ? "index" extends keyof Each
            ? Each["index"]
            : undefined
          : never
        : never;
    }) => VNode[];
    cell?: (scope: {
      item: NonNullable<
        NonNullable<readonly ViewerPage[]> extends readonly (infer Each)[] ? Each : unknown
      > extends infer Each
        ? Each extends unknown
          ? "item" extends keyof Each
            ? Each["item"]
            : undefined
          : never
        : never;
      index: NonNullable<
        NonNullable<readonly ViewerPage[]> extends readonly (infer Each)[] ? Each : unknown
      > extends infer Each
        ? Each extends unknown
          ? "index" extends keyof Each
            ? Each["index"]
            : undefined
          : never
        : never;
    }) => VNode[];
  }>,
  setup(props, { attrs, emit, slots, expose }) {
    const listens = useListens();
    const env = useConfig();
    const element = ref<HTMLElement | null>(null);
    const overview = ref<HTMLElement | null>(null);
    const binding = bindController(() =>
      createMediaViewerController({
        items: () => props.items,
        at: () => props.at,
        defaultAt: props.defaultAt,
        onAtChange: (value) => emit("update:at", value),
        layout: () => props.layout,
        rtl: () => props.rtl,
        coverAlone: () => props.coverAlone,
        panes: () => props.panes,
        scale: () => props.scale,
        defaultScale: props.defaultScale,
        onScaleChange: (value) => emit("update:scale", value),
        stripStep: () => props.stripStep,
        stripSpeed: () => props.stripSpeed,
        paused: () => props.paused,
        overview: () => props.overview,
        defaultOverview: props.defaultOverview,
        onOverviewChange: (value) => emit("update:overview", value),
        preload: () => props.preload,
        playing: () => props.playing,
        defaultPlaying: props.defaultPlaying,
        onPlayingChange: (value) => emit("update:playing", value),
        interval: () => props.interval,
        chrome: () => props.chrome,
        defaultChrome: props.defaultChrome,
        onChromeChange: (value) => emit("update:chrome", value),
        chromeDelay: () => props.chromeDelay,
        apart: () => props.apart,
        defaultPlace: props.defaultPlace,
        get onPlaceChange() {
          return props.onPlaceChange;
        },
        tapSides: () => props.tapSides,
        get onTap() {
          return props.onTap;
        },
        quickTap: () => props.quickTap,
        get onLargeChange() {
          return props.onLargeChange;
        },
        onClose: listens("close") ? () => emit("close") : undefined,
        get onPastEnd() {
          return props.onPastEnd;
        },
        get origin() {
          return props.origin;
        },
        label: () => props.label,
        locale: () => env().locale,
        strings: () => env().strings?.mediaViewer,
      }),
    );
    MediaViewerContext.provide(binding);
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
    whileOn(
      () => binding.read().isOverview(),
      () => binding.read().observeOverview(overview.value),
    );
    expose({
      goTo: binding.controller.goTo,
      turn: binding.controller.turn,
      zoomTo: binding.controller.zoomTo,
      close: binding.controller.close,
      getPlace: binding.controller.getPlace,
      getScroller: binding.controller.getScroller,
      setChrome: binding.controller.setChrome,
    });
    return () => {
      const controller = binding.read();
      return h(
        "div",
        addStyle(
          {
            ...partProps(controller.getRootProps(), attrs),
            ref: element,
            class: [
              "wui-media-viewer",
              "wui-fills",
              "dark",
              props.framed && "wui-media-viewer--framed",
              attrs.class,
            ],
          },
          {
            "--wui-media-viewer-row-gap": cssLength(props.stripGap),
            "--wui-media-viewer-start": cssLength(props.stripStart),
            "--wui-media-viewer-end": cssLength(props.stripEnd),
          },
        ),
        [
          h(
            "div",
            { ...partProps(controller.getBackdropProps()), class: "wui-media-viewer__backdrop" },
            [
              slots.ground !== undefined || props.ambient
                ? controller.getGrounds().map((behind) =>
                    h(Fragment, { key: behind?.key }, [
                      h(
                        "div",
                        {
                          ...partProps(controller.getGroundProps(behind)),
                          class: "wui-media-viewer__ground",
                        },
                        [
                          slots.ground !== undefined
                            ? slots.ground?.({ item: behind?.item, index: behind?.index })
                            : h("img", {
                                src: behind?.item?.thumbnail ?? behind?.item?.src,
                                alt: "",
                                decoding: "async",
                              }),
                        ],
                      ),
                    ]),
                  )
                : null,
            ],
          ),
          h("div", { ...partProps(controller.getStageProps()), class: "wui-media-viewer__stage" }, [
            controller.isStrip()
              ? h(
                  "div",
                  { ...partProps(controller.getColumnProps()), class: "wui-media-viewer__column" },
                  [
                    h("div", {
                      ...partProps(controller.getSpaceProps("before")),
                      class: "wui-media-viewer__space",
                    }),
                    controller.getPages().map((page) =>
                      h(Fragment, { key: page?.key }, [
                        h(
                          "div",
                          {
                            ...partProps(controller.getFrameProps(page)),
                            class: "wui-media-viewer__frame",
                          },
                          [
                            page?.near
                              ? [
                                  slots.default !== undefined
                                    ? h(SlotContent, {
                                        render: slots.default,
                                        item: page?.item,
                                        index: page?.index,
                                      })
                                    : [
                                        controller.isFailed(page)
                                          ? h(
                                              "button",
                                              {
                                                ...partProps(controller.getRetryProps(page)),
                                                class: "wui-media-viewer__retry",
                                              },
                                              "↻",
                                            )
                                          : h("img", {
                                              ...partProps(controller.getPictureProps(page)),
                                              class: "wui-media-viewer__picture",
                                            }),
                                      ],
                                  slots.overlay !== undefined
                                    ? h(
                                        "div",
                                        { class: "wui-media-viewer__overlay" },
                                        slots.overlay?.({ item: page?.item, index: page?.index }),
                                      )
                                    : null,
                                ]
                              : null,
                          ],
                        ),
                      ]),
                    ),
                    h("div", {
                      ...partProps(controller.getSpaceProps("after")),
                      class: "wui-media-viewer__space",
                    }),
                  ],
                )
              : h(
                  "div",
                  { ...partProps(controller.getTrackProps()), class: "wui-media-viewer__track" },
                  controller.getSheets().map((sheet) =>
                    h(Fragment, { key: sheet?.key }, [
                      h(
                        "div",
                        {
                          ...partProps(controller.getSlideProps(sheet)),
                          class: "wui-media-viewer__slide",
                        },
                        h(
                          "div",
                          {
                            ...partProps(controller.getZoomProps(sheet)),
                            class: "wui-media-viewer__zoom",
                          },
                          (sheet?.pages ?? []).map((page) =>
                            h(Fragment, { key: page?.key }, [
                              h(
                                "div",
                                {
                                  ...partProps(controller.getFrameProps(page)),
                                  class: "wui-media-viewer__frame",
                                },
                                [
                                  page?.near
                                    ? [
                                        slots.default !== undefined
                                          ? h(SlotContent, {
                                              render: slots.default,
                                              item: page?.item,
                                              index: page?.index,
                                            })
                                          : [
                                              controller.isFailed(page)
                                                ? h(
                                                    "button",
                                                    {
                                                      ...partProps(controller.getRetryProps(page)),
                                                      class: "wui-media-viewer__retry",
                                                    },
                                                    "↻",
                                                  )
                                                : h("img", {
                                                    ...partProps(controller.getPictureProps(page)),
                                                    class: "wui-media-viewer__picture",
                                                  }),
                                            ],
                                        slots.overlay !== undefined
                                          ? h(
                                              "div",
                                              { class: "wui-media-viewer__overlay" },
                                              slots.overlay?.({
                                                item: page?.item,
                                                index: page?.index,
                                              }),
                                            )
                                          : null,
                                      ]
                                    : null,
                                ],
                              ),
                            ]),
                          ),
                        ),
                      ),
                    ]),
                  ),
                ),
          ]),
          h("div", { class: ["wui-media-viewer__bar", "wui-media-viewer__bar--top"] }, [
            slots.top !== undefined
              ? controller.getCurrent().map((current) =>
                  h(Fragment, { key: "current" }, [
                    h(
                      "div",
                      { class: "wui-media-viewer__own" },
                      slots.top?.({
                        item: current?.item,
                        index: current?.index,
                        pane: controller.getPane(),
                        panes: controller.getPanes(),
                      }),
                    ),
                  ]),
                )
              : [
                  h("span", { "aria-live": "polite", class: "wui-media-viewer__count" }, [
                    slots.count !== undefined
                      ? controller.getCurrent().map((current) =>
                          h(Fragment, { key: "current" }, [
                            h(
                              "div",
                              { class: "wui-media-viewer__own" },
                              slots.count?.({
                                item: current?.item,
                                index: current?.index,
                                pane: controller.getPane(),
                                panes: controller.getPanes(),
                              }),
                            ),
                          ]),
                        )
                      : [controller.hasCount() ? controller.getCountText() : null],
                  ]),
                  slots.actions !== undefined
                    ? controller
                        .getCurrent()
                        .map((current) =>
                          h(Fragment, { key: "current" }, [
                            h(
                              "div",
                              { class: "wui-media-viewer__actions" },
                              slots.actions?.({ item: current?.item, index: current?.index }),
                            ),
                          ]),
                        )
                    : null,
                  props.pages
                    ? h(
                        "button",
                        {
                          ...partProps(controller.getPagesProps()),
                          class: "wui-media-viewer__button",
                        },
                        "▦",
                      )
                    : null,
                  props.slideshow
                    ? h(
                        "button",
                        {
                          ...partProps(controller.getPlayProps()),
                          class: "wui-media-viewer__button",
                        },
                        [controller.isPlaying() ? "❚❚" : "▶"],
                      )
                    : null,
                  listens("close")
                    ? h(
                        "button",
                        {
                          ...partProps(controller.getCloseProps()),
                          class: "wui-media-viewer__button",
                        },
                        glyph("close"),
                      )
                    : null,
                ],
          ]),
          !controller.isStrip()
            ? [
                h(
                  "button",
                  {
                    ...partProps(controller.getPreviousProps()),
                    class: ["wui-media-viewer__button", "wui-media-viewer__turn"],
                  },
                  glyph("chevron-left"),
                ),
                h(
                  "button",
                  {
                    ...partProps(controller.getNextProps()),
                    class: [
                      "wui-media-viewer__button",
                      "wui-media-viewer__turn",
                      "wui-media-viewer__turn--next",
                    ],
                  },
                  glyph("chevron-left"),
                ),
              ]
            : null,
          h("div", { class: ["wui-media-viewer__bar", "wui-media-viewer__bar--bottom"] }, [
            slots.bottom !== undefined
              ? controller.getCurrent().map((current) =>
                  h(Fragment, { key: "current" }, [
                    h(
                      "div",
                      { class: "wui-media-viewer__own" },
                      slots.bottom?.({
                        item: current?.item,
                        index: current?.index,
                        pane: controller.getPane(),
                        panes: controller.getPanes(),
                      }),
                    ),
                  ]),
                )
              : [
                  controller
                    .getCurrent()
                    .map((current) =>
                      h(Fragment, { key: "current" }, [
                        slots.caption !== undefined || current?.item?.caption !== undefined
                          ? h("div", { class: "wui-media-viewer__caption" }, [
                              slots.caption !== undefined
                                ? slots.caption?.({ item: current?.item, index: current?.index })
                                : current?.item?.caption,
                            ])
                          : null,
                      ]),
                    ),
                  props.rail
                    ? h(
                        "div",
                        {
                          ...partProps(controller.getRailProps()),
                          class: "wui-media-viewer__rail",
                        },
                        h(
                          "div",
                          { class: "wui-media-viewer__thumbs" },
                          controller.getThumbs().map((small) =>
                            h(Fragment, { key: small?.key }, [
                              h(
                                "button",
                                {
                                  ...partProps(controller.getThumbProps(small)),
                                  class: "wui-media-viewer__thumb",
                                },
                                [
                                  slots.thumb !== undefined
                                    ? slots.thumb?.({ item: small?.item, index: small?.index })
                                    : [
                                        small?.item?.thumbnail !== undefined
                                          ? h("img", {
                                              src: small?.item?.thumbnail,
                                              alt: "",
                                              decoding: "async",
                                            })
                                          : small?.index + 1,
                                      ],
                                ],
                              ),
                            ]),
                          ),
                        ),
                      )
                    : null,
                  props.scrubber
                    ? h("input", {
                        ...partProps(controller.getScrubProps()),
                        class: "wui-media-viewer__scrub",
                      })
                    : null,
                ],
          ]),
          controller.isOverview()
            ? h(
                "div",
                {
                  ...partProps(controller.getOverviewProps()),
                  ref: overview,
                  class: "wui-media-viewer__overview",
                },
                h(
                  "div",
                  { ...partProps(controller.getCellsProps()), class: "wui-media-viewer__cells" },
                  controller.getCells().map((place) =>
                    h(Fragment, { key: place?.key }, [
                      h(
                        "button",
                        {
                          ...partProps(controller.getCellProps(place)),
                          class: "wui-media-viewer__cell",
                        },
                        [
                          slots.cell !== undefined
                            ? slots.cell?.({ item: place?.item, index: place?.index })
                            : [
                                place?.item?.thumbnail !== undefined
                                  ? h("img", {
                                      src: place?.item?.thumbnail,
                                      alt: "",
                                      decoding: "async",
                                    })
                                  : null,
                              ],
                          h(
                            "span",
                            { class: "wui-media-viewer__number" },
                            controller.getCellNumber(place),
                          ),
                        ],
                      ),
                    ]),
                  ),
                ),
              )
            : null,
        ],
      );
    };
  },
});

/**
 * Pictures as large as the window: fingers, wheel and keys make one larger, move it, turn to the
 * next and pull it away. It stands in a Dialog of `size="screen"`.
 */
export const MediaViewer = MediaViewerComponent as unknown as WithMethods<
  typeof MediaViewerComponent,
  Pick<
    MediaViewerController,
    "goTo" | "turn" | "zoomTo" | "close" | "getPlace" | "getScroller" | "setChrome"
  >
>;
