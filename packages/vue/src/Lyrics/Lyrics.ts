// Generated from packages/core/src/blueprint/components/lyrics.ts by packages/vue/scripts/generate.ts: change the blueprint, not this file.
// @generated e98c1e8c93a489da
import {
  createLyricsController,
  type LyricsController,
  type LyricsLine,
  lyricsStrings,
} from "@weiui/core";
import { defineComponent, Fragment, h, type PropType, ref, type SlotsType, type VNode } from "vue";
import { stringsOf, useConfig } from "../binding/config";
import { createContext } from "../binding/context";
import { glyph } from "../binding/glyphs";
import { useSync } from "../binding/page";
import { partProps, useListens } from "../binding/part-props";
import { type BindingOf, bindController, type WithMethods } from "../binding/use-core-controller";
import { whileOn } from "../binding/when";

export const LyricsContext = /* @__PURE__ */ createContext<BindingOf<LyricsController>>("Lyrics");

const LyricsComponent = /* @__PURE__ */ defineComponent({
  name: "WuiLyrics",
  inheritAttrs: false,
  props: {
    /** The lines, in the order they are sung. */
    lines: { type: Array as PropType<readonly LyricsLine[]>, required: true },
    /** Where the song was, in seconds, as it last started, stopped or jumped. */
    position: Number,
    /** How fast it goes: 1 while it plays, 0 while it stands. It goes on by itself. */
    rate: { type: Number, default: 0 },
    /**
     * Which one plays: with another the clock is set anew, though it begins where the last one
     * did.
     */
    trackKey: { type: [Number, String] as PropType<string | number> },
    /** How much later than it says each line is sung, in seconds; earlier below 0. */
    offset: { type: Number, default: 0 },
    /** How far down the view the line that is sung stays, from 0 to 1. */
    eye: { type: Number, default: 0.4 },
    /** What it is, for a screen reader. */
    label: String,
    /**
     * The place of the line a reader looked for, from 0: brought to where the eye is, and marked.
     * The line that is sung is let go of.
     */
    foundLine: Number,
    /** Larger letters, for a page of their own. */
    large: Boolean,
  },
  emits: {
    seek: (_position: number) => true,
    followChange: (_following: boolean) => true,
    eyeLineChange: (_line: number | undefined) => true,
  },
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  setup(props, { attrs, emit, slots, expose }) {
    const listens = useListens();
    const env = useConfig();
    const viewport = ref<HTMLElement | null>(null);
    const binding = bindController(() =>
      createLyricsController({
        lines: () => props.lines,
        position: () => props.position,
        rate: () => props.rate,
        trackKey: () => props.trackKey,
        offset: () => props.offset,
        eye: () => props.eye,
        label: () => props.label,
        onSeek: listens("seek") ? (position: number) => emit("seek", position) : undefined,
        onFollowChange: (following: boolean) => emit("followChange", following),
        foundLine: () => props.foundLine,
        onEyeLineChange: listens("eyeLineChange")
          ? (line: number | undefined) => emit("eyeLineChange", line)
          : undefined,
        locale: () => env().locale,
        strings: () => env().strings?.lyrics,
      }),
    );
    LyricsContext.provide(binding);
    whileOn(
      () => true,
      () => binding.read().watch(viewport.value),
    );
    useSync(
      () => binding.read().getRules(),
      () => binding.read().sync(),
    );
    useSync(
      () => props.foundLine,
      () => binding.read().showFound(),
    );
    expose({ resume: binding.controller.resume });
    return () => {
      const controller = binding.read();
      return h(
        "div",
        {
          ...partProps(controller.getRootProps(), attrs),
          class: [
            "wui-lyrics",
            props.large && "wui-lyrics--lg",
            controller.isTimed() && "wui-lyrics--timed",
            attrs.class,
          ],
        },
        [
          h(
            "div",
            {
              ...partProps(controller.getViewportProps()),
              ref: viewport,
              class: "wui-lyrics__viewport",
            },
            [
              slots.default?.(),
              props.lines.map((line, place) =>
                h(Fragment, { key: line?.id ?? place }, [
                  controller.canSeek(line)
                    ? h(
                        "button",
                        { ...partProps(controller.getLineProps(line)), class: "wui-lyrics__line" },
                        [
                          h("span", { class: "wui-lyrics__text" }, [
                            line?.words !== undefined
                              ? (line?.words ?? []).map((word, nth) =>
                                  h(Fragment, { key: word?.id ?? nth }, [
                                    h(
                                      "span",
                                      { ...partProps(controller.getWordProps()) },
                                      word?.text,
                                    ),
                                  ]),
                                )
                              : line?.text,
                          ]),
                          line?.translation !== undefined
                            ? h(
                                "span",
                                {
                                  ...partProps(controller.getTranslationProps()),
                                  class: "wui-lyrics__translation",
                                },
                                line?.translation,
                              )
                            : null,
                        ],
                      )
                    : h(
                        "div",
                        { ...partProps(controller.getLineProps(line)), class: "wui-lyrics__line" },
                        [
                          h("span", { class: "wui-lyrics__text" }, [
                            line?.words !== undefined
                              ? (line?.words ?? []).map((word, nth) =>
                                  h(Fragment, { key: word?.id ?? nth }, [
                                    h(
                                      "span",
                                      { ...partProps(controller.getWordProps()) },
                                      word?.text,
                                    ),
                                  ]),
                                )
                              : line?.text,
                          ]),
                          line?.translation !== undefined
                            ? h(
                                "span",
                                {
                                  ...partProps(controller.getTranslationProps()),
                                  class: "wui-lyrics__translation",
                                },
                                line?.translation,
                              )
                            : null,
                        ],
                      ),
                ]),
              ),
            ],
          ),
          controller.isTimed() && !binding.state.value.following
            ? h(
                "button",
                { ...partProps(controller.getResumeProps()), class: "wui-lyrics__resume" },
                [
                  h("span", { "aria-hidden": "true" }, glyph("chevron-down")),
                  h("span", null, stringsOf(env, "lyrics", lyricsStrings).resume),
                ],
              )
            : null,
        ],
      );
    };
  },
});

/**
 * The words of a song in the height it is given: the line that is sung stays where the eye is
 * until the reader scrolls. It goes on by itself from `position` at `rate`: give it a new
 * position only as the song starts, stops or jumps, and another `trackKey` for another song.
 */
export const Lyrics = LyricsComponent as unknown as WithMethods<
  typeof LyricsComponent,
  Pick<LyricsController, "resume">
>;
