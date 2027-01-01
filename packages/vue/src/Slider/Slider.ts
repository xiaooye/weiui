// Generated from packages/core/src/blueprint/components/slider.ts by packages/vue/scripts/generate.ts: change the blueprint, not this file.
// @generated 577e95c5a69002bc
import {
  announceFormValue,
  createSliderController,
  cssLength,
  fieldValidityProps,
  formFieldInvalid,
  formValueText,
  measureElement,
  readDirection,
  type SliderController,
  type SliderOrientation,
  type SliderSegment,
  type SliderValue,
  type SliderVariant,
} from "@weiui/core";
import { defineComponent, h, type PropType, ref, type SlotsType, useId, type VNode } from "vue";
import { useConfig } from "../binding/config";
import { createContext } from "../binding/context";
import { diagnosed, ownerHeld } from "../binding/diagnostics";
import { useFormReset, useSync } from "../binding/page";
import { addStyle, partProps, useListens, without } from "../binding/part-props";
import { type BindingOf, bindController } from "../binding/use-core-controller";
import { FieldContext } from "../Field/Field";
import { FormContext } from "../Form/Form";

export const SliderContext =
  /* @__PURE__ */ createContext<BindingOf<SliderController<SliderValue>>>("Slider");

/** The classes of Slider's variants, by prop and value. */
const sliderVariants = {
  handle: { always: "", hover: "wui-slider--handle-hover", none: "wui-slider--handle-none" },
} as const;

export const Slider = /* @__PURE__ */ defineComponent({
  name: "WuiSlider",
  inheritAttrs: false,
  props: {
    /** The ID its parts' IDs are derived from. Generated when absent. */
    id: String,
    /** The lowest value. */
    min: { type: Number, default: 0 },
    /** The highest value. */
    max: { type: Number, default: 100 },
    /** How far an arrow key moves a thumb; a pointer snaps to multiples of it from `min`. */
    step: { type: Number, default: 1 },
    /**
     * Where the fill of a slider with one thumb begins, for a value that goes both ways: more, or
     * less, than usual.
     */
    origin: Number,
    /**
     * The owner's value, while it holds one: shown as given, and changes are only reported.
     * `v-model`.
     */
    modelValue: { type: [Array, Number] as PropType<SliderValue> },
    /**
     * The value at first, when the slider holds it itself: a number for one thumb, a list for one
     * thumb per value. Its shape is the shape `onValueChange` reports in.
     */
    defaultValue: { type: [Array, Number] as PropType<SliderValue> },
    disabled: Boolean,
    /**
     * The value is only shown: no pointer moves it, and Tab passes it by. A `line` is then a
     * progress bar to assistive technology.
     */
    readOnly: { type: Boolean, default: false },
    orientation: { type: String as PropType<SliderOrientation>, default: "horizontal" },
    /**
     * `track`: a track with a thumb for each value. `line`: a thin line, always horizontal, that
     * takes only its own height in the layout (where a song is, a volume). It is pressed and
     * dragged in the room around it; an arrow key moves it by 5, or by a tenth of its length
     * where that is less, and a Page key by a tenth.
     */
    variant: { type: String as PropType<SliderVariant>, default: "track" },
    /** On a line, how far what it plays has arrived: drawn between the line and its value. */
    buffered: Number,
    /**
     * Where the segments of a line begin, in any order: it is cut there. The name of the segment
     * under the pointer shows above the line, and a screen reader hears it after the value.
     */
    marks: { type: Array as PropType<readonly SliderSegment[]> },
    /**
     * How much the value of a line grows each second by itself, so that a player says where it is
     * only as it starts, stops or jumps. While it is given (`0`: it stands still), the line goes
     * on from `value`, or from where a person puts it, and is back at `value` when that, `min` or
     * `max` changes: with a new length, give the place anew. Where it has come to is not
     * reported. For a line of one number.
     */
    rate: Number,
    /**
     * What goes along the line, for a line with a `rate`: something else begins at `value`,
     * though that and its length are what they were.
     */
    trackKey: { type: [Number, String] as PropType<string | number> },
    /**
     * The words for a value, for `aria-valuetext` and the tooltip; none leaves the number alone.
     */
    formatValueText: { type: Function as PropType<(value: number) => string> },
    /** The words for the value under the pointer over a line. */
    formatHint: { type: Function as PropType<(value: number) => string> },
    /** 在定位容器或 Image 图层底部叠放单值 line 滑块。传入时间格式化函数，指向、拖动或键盘聚焦时显示当前位置和总时长。读屏文字由 formatValueText 指定。 */
    mediaTime: { type: Function as PropType<(value: number) => string> },
    /** How thick a line is: pixels, or a CSS length. Default: 2 pixels, 4 for a finger. */
    lineWidth: { type: [Number, String] as PropType<string | number> },
    /**
     * How large the dot at a line's value is: pixels, or a CSS length. Default: 8 pixels, 12 for
     * a finger.
     */
    handleSize: { type: [Number, String] as PropType<string | number> },
    /**
     * Names the slider; a slider of two thumbs names them its minimum and maximum. Without it,
     * the `aria-label` written on the slider.
     */
    label: String,
    /**
     * Shows the value above a thumb while it is focused or dragged; on a line, the value under
     * the pointer, above it.
     */
    showTooltip: Boolean,
    /**
     * The name the values are submitted under with a form, joined with commas: a hidden input
     * carries them.
     */
    name: String,
    /** The ID of the form the values are submitted with, when not the one it sits in. */
    form: String,
    /**
     * @remarks The dot at a line's value: `always` there, there on `hover` (and while it is
     * dragged, or has the keyboard's focus), or `none`.
     */
    handle: { type: String as PropType<"always" | "hover" | "none">, default: undefined },
  },
  emits: {
    "update:modelValue": (_value: SliderValue) => true,
    valueCommit: (_value: SliderValue) => true,
  },
  slots: Object as SlotsType<{
    default?: () => VNode[];
    hint?: (scope: { value: number; label: string | undefined }) => VNode[];
  }>,
  setup(supplied, { attrs, emit, slots }) {
    const listens = useListens();
    const env = useConfig();
    const fallback = { handle: "always" };
    const props = new Proxy(supplied, {
      get(target, key) {
        const value = Reflect.get(target, key);
        if (value !== undefined || !Object.hasOwn(fallback, key)) return value;
        const name = key as keyof typeof fallback;
        return env().defaults?.Slider?.[name] ?? fallback[name];
      },
    }) as typeof supplied & {
      [K in keyof typeof fallback]: Exclude<(typeof supplied)[K], undefined>;
    };
    const generatedId = useId();
    const field = FieldContext.optional();
    const form = FormContext.optional();
    const element = ref<HTMLElement | null>(null);
    const formAnchor = ref<HTMLElement | null>(null);
    ownerHeld("Slider", props, ["modelValue"]);
    const binding = bindController(
      () =>
        createSliderController({
          id: props.id ?? generatedId,
          min: () => props.min,
          max: () => props.max,
          step: () => props.step,
          origin: () => props.origin,
          value: () => props.modelValue,
          defaultValue: props.defaultValue,
          onValueChange: (value) =>
            emit("update:modelValue", Array.isArray(value) ? [...value] : value),
          onValueCommit: listens("valueCommit")
            ? (value: SliderValue) => emit("valueCommit", value)
            : undefined,
          disabled: () => props.disabled,
          readOnly: () => props.readOnly,
          orientation: () => props.orientation,
          variant: () => props.variant,
          buffered: () => props.buffered,
          marks: () => props.marks,
          rate: () => props.rate,
          trackKey: () => props.trackKey,
          showHint: () => slots.hint !== undefined || props.showTooltip,
          label: () => props.label ?? (attrs["aria-label"] as string | undefined),
          labelledBy: () => attrs["aria-labelledby"] as string | undefined,
          describedBy: () => attrs["aria-describedby"] as string | undefined,
          get formatValueText() {
            return props.formatValueText;
          },
          get formatHint() {
            return props.formatHint;
          },
          measure: measureElement,
          direction: readDirection,
          locale: () => env().locale,
          strings: () => env().strings?.slider,
        }),
      (controller) => controller.halt(),
    );
    SliderContext.provide(binding);
    useFormReset(
      () => formAnchor.value,
      () => binding.read().syncValue(props.defaultValue ?? props.min ?? 0),
    );
    useSync(
      () => binding.read().getValues(),
      () => announceFormValue(formAnchor.value),
    );
    useSync(
      () => binding.read().getPace(),
      () => binding.read().glide(element.value),
    );
    return () => {
      const controller = binding.read();
      return h(
        "div",
        addStyle(
          {
            ...partProps(
              controller.getRootProps(),
              without(attrs, ["aria-label", "aria-labelledby", "aria-describedby"]),
            ),
            ref: element,
            ...diagnosed({ label: "Slider", visible: "Slider" }),
            class: [
              "wui-slider",
              props.variant === "line" && "wui-slider--line",
              props.variant === "line" && props.mediaTime !== undefined && "wui-slider--media",
              props.orientation === "vertical" &&
                !(props.variant === "line") &&
                "wui-slider--vertical",
              sliderVariants.handle[props.handle],
              attrs.class,
            ],
          },
          {
            "--wui-slider-line": cssLength(props.lineWidth),
            "--wui-slider-dot": cssLength(props.handleSize),
          },
        ),
        [
          h(
            "div",
            {
              ...partProps(controller.getTrackProps()),
              class: [
                !(props.variant === "line") && "wui-slider__track",
                props.variant === "line" && "wui-slider__lane",
              ],
            },
            [
              props.variant === "line"
                ? h("div", { ...partProps(controller.getLineProps()), class: "wui-slider__line" }, [
                    props.buffered !== undefined
                      ? h("div", {
                          ...partProps(controller.getBufferedProps()),
                          class: "wui-slider__buffered",
                        })
                      : null,
                    h("div", {
                      ...partProps(controller.getRangeProps()),
                      class: "wui-slider__played",
                    }),
                  ])
                : h("div", { ...partProps(controller.getRangeProps()), class: "wui-slider__fill" }),
              slots.default?.(),
              props.variant === "line"
                ? [
                    !props.readOnly
                      ? [
                          controller.getValues()?.[0] !== undefined
                            ? [
                                h("div", {
                                  ...partProps(
                                    fieldValidityProps(
                                      controller.getThumbProps(0),
                                      field?.read(),
                                      formFieldInvalid(form?.read(), props.name),
                                    ),
                                  ),
                                  class: "wui-slider__grip",
                                }),
                                h("div", {
                                  ...partProps(controller.getHandleProps(0)),
                                  class: "wui-slider__handle",
                                }),
                              ]
                            : null,
                          controller.getValues()?.[1] !== undefined
                            ? [
                                h("div", {
                                  ...partProps(
                                    fieldValidityProps(
                                      controller.getThumbProps(1),
                                      field?.read(),
                                      formFieldInvalid(form?.read(), props.name),
                                    ),
                                  ),
                                  class: "wui-slider__grip",
                                }),
                                h("div", {
                                  ...partProps(controller.getHandleProps(1)),
                                  class: "wui-slider__handle",
                                }),
                              ]
                            : null,
                        ]
                      : null,
                    controller.isHintShown()
                      ? h(
                          "div",
                          { ...partProps(controller.getHintProps()), class: "wui-slider__hint" },
                          slots.hint?.({
                            value: controller.getHintValue(),
                            label: controller.getSegmentLabel(controller.getHintValue()),
                          }) ??
                            h("div", { class: "wui-slider__hint-text" }, [
                              controller.getSegmentLabel(controller.getHintValue()) !== undefined
                                ? h(
                                    "span",
                                    { class: "wui-slider__hint-name" },
                                    controller.getSegmentLabel(controller.getHintValue()),
                                  )
                                : null,
                              props.showTooltip
                                ? h("span", null, controller.formatHint(controller.getHintValue()))
                                : null,
                            ]),
                        )
                      : null,
                  ]
                : [
                    controller.getValues()?.[0] !== undefined
                      ? h(
                          "div",
                          {
                            ...partProps(
                              fieldValidityProps(
                                controller.getThumbProps(0),
                                field?.read(),
                                formFieldInvalid(form?.read(), props.name),
                              ),
                            ),
                            class: "wui-slider__thumb",
                          },
                          [
                            props.showTooltip && controller.isThumbActive(0)
                              ? h(
                                  "span",
                                  {
                                    ...partProps(controller.getTooltipProps()),
                                    class: "wui-slider__tooltip",
                                  },
                                  controller.formatValue(controller.getValues()?.[0] ?? 0),
                                )
                              : null,
                          ],
                        )
                      : null,
                    controller.getValues()?.[1] !== undefined
                      ? h(
                          "div",
                          {
                            ...partProps(
                              fieldValidityProps(
                                controller.getThumbProps(1),
                                field?.read(),
                                formFieldInvalid(form?.read(), props.name),
                              ),
                            ),
                            class: "wui-slider__thumb",
                          },
                          [
                            props.showTooltip && controller.isThumbActive(1)
                              ? h(
                                  "span",
                                  {
                                    ...partProps(controller.getTooltipProps()),
                                    class: "wui-slider__tooltip",
                                  },
                                  controller.formatValue(controller.getValues()?.[1] ?? 0),
                                )
                              : null,
                          ],
                        )
                      : null,
                  ],
            ],
          ),
          props.variant === "line" && props.mediaTime !== undefined
            ? h("span", { "aria-hidden": "true", dir: "ltr", class: "wui-slider__clock" }, [
                props.mediaTime(controller.getValues()?.[0] ?? 0),
                h("span", { class: "wui-slider__duration" }, [
                  " / ",
                  props.mediaTime(props.max ?? 100),
                ]),
              ])
            : null,
          props.name !== undefined
            ? h("input", {
                ...partProps(controller.getHiddenInputProps(props.name), {
                  form: props.form,
                  disabled: props.disabled,
                }),
              })
            : null,
          h("input", {
            "data-wui-component": "slider",
            "data-part": "hiddenInput",
            "data-wui-name": props.name,
            "data-wui-control": controller.getRootProps()?.attributes?.id,
            type: "hidden",
            form: props.form,
            tabindex: "-1",
            "aria-hidden": "true",
            autocomplete: "off",
            disabled: props.disabled,
            value: formValueText(controller.getValues()),
            ref: formAnchor,
          }),
        ],
      );
    };
  },
});

/** A mark on the track at `value`; its content, if any, is its label. */
export const SliderMark = /* @__PURE__ */ defineComponent({
  name: "WuiSliderMark",
  inheritAttrs: false,
  props: {
    /** Where on the track it stands. */
    value: { type: Number, required: true },
  },
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  setup(props, { attrs, slots }) {
    const root = SliderContext.use("SliderMark");
    return () => {
      const controller = root.read();
      return h(
        "div",
        {
          ...partProps(controller.getMarkProps(props.value), attrs),
          class: ["wui-slider__mark", attrs.class],
        },
        [
          slots.default !== undefined
            ? h("span", { class: "wui-slider__mark-label" }, slots.default?.())
            : null,
        ],
      );
    };
  },
});
