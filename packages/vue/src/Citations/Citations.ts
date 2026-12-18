// Generated from packages/core/src/blueprint/components/ai/citations.ts by packages/vue/scripts/generate.ts: change the blueprint, not this file.
// @generated 83925d29910986de
import {
  type CitationsController,
  createCitationsController,
  type SourcePart,
} from "@weiui/core/ai";
import {
  defineComponent,
  Fragment,
  h,
  type PropType,
  ref,
  type SlotsType,
  useId,
  type VNode,
} from "vue";
import { useConfig, useReducedMotion } from "../binding/config";
import { createContext } from "../binding/context";
import { useDocumentKeys } from "../binding/page";
import { partProps, without } from "../binding/part-props";
import { type BindingOf, bindController } from "../binding/use-core-controller";

export const CitationsContext =
  /* @__PURE__ */ createContext<BindingOf<CitationsController>>("Citations");

/**
 * The markers and the source list of one message: its content holds the response's text with its
 * `CitationMarker`s, and its `CitationSources`.
 */
export const Citations = /* @__PURE__ */ defineComponent({
  name: "WuiCitations",
  inheritAttrs: false,
  props: {
    /** The ID its parts' IDs are derived from. Generated when absent. */
    id: String,
    /** The message's sources. */
    sources: { type: Array as PropType<readonly SourcePart[]>, required: true },
    /** Each source's number. */
    numbers: { type: Object as PropType<ReadonlyMap<string, number>> },
    linkTarget: { type: String as PropType<"_blank" | "_self">, default: "_blank" },
    allowedProtocols: { type: Array as PropType<readonly string[]> },
  },
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  setup(props, { slots }) {
    const env = useConfig();
    const readReducedMotion = useReducedMotion();
    const generatedId = useId();
    const binding = bindController(() =>
      createCitationsController({
        id: props.id ?? generatedId,
        sources: () => props.sources,
        numbers: () => props.numbers,
        linkTarget: props.linkTarget,
        allowedProtocols: props.allowedProtocols,
        strings: () => env().strings?.ai,
        locale: () => env().locale,
        announcer: env().announcer,
        reducedMotion: () => readReducedMotion(),
      }),
    );
    CitationsContext.provide(binding);
    useDocumentKeys(
      () => binding.state.value.preview !== undefined,
      (event) => binding.controller.documentKeyDown(event),
    );
    return () => {
      binding.read();
      return slots.default?.();
    };
  },
});

/**
 * A numbered link to its source in the list, named "Source n", described by a preview that shows
 * on hover and focus. A source the message does not give renders as `[n]` text.
 */
export const CitationMarker = /* @__PURE__ */ defineComponent({
  name: "WuiCitationMarker",
  inheritAttrs: false,
  props: {
    /** The source's `sourceId`. */
    sourceId: { type: String, required: true },
  },
  setup(props, { attrs }) {
    const root = CitationsContext.use("CitationMarker");
    const link = ref<HTMLElement | null>(null);
    return () => {
      const controller = root.read();
      return controller.getSource(props.sourceId)?.known &&
        controller.getSource(props.sourceId)?.number !== undefined
        ? h(
            "span",
            {
              ...partProps(controller.getAnchorProps(), { style: attrs.style }),
              class: [attrs.class],
            },
            [
              h(
                "sup",
                null,
                h(
                  "a",
                  {
                    ...partProps(
                      controller.getMarkerProps(props.sourceId),
                      without(attrs, ["class", "style"]),
                    ),
                    ref: link,
                  },
                  controller.getMarkerText(props.sourceId),
                ),
              ),
              h("span", { ...partProps(controller.getPreviewProps(props.sourceId)) }, [
                h(
                  "span",
                  { ...partProps(controller.getPreviewTitleProps()) },
                  controller.getSource(props.sourceId)?.title,
                ),
                !(controller.getSource(props.sourceId)?.host === "")
                  ? [
                      " ",
                      h(
                        "span",
                        { ...partProps(controller.getPreviewHostProps()) },
                        controller.getSource(props.sourceId)?.host,
                      ),
                    ]
                  : null,
                !(controller.getSource(props.sourceId)?.snippet === "")
                  ? [
                      " ",
                      h(
                        "span",
                        { ...partProps(controller.getPreviewSnippetProps()) },
                        controller.getSource(props.sourceId)?.snippet,
                      ),
                    ]
                  : null,
              ]),
            ],
          )
        : h(
            "span",
            {
              ...partProps(controller.getMarkerProps(props.sourceId), { style: attrs.style }),
              class: [attrs.class],
            },
            controller.getMarkerText(props.sourceId),
          );
    };
  },
});

/**
 * The numbered list of the message's sources, under a "Sources" heading: a `CitationSource` for
 * every source, in number order, unless its content gives them.
 */
export const CitationSources = /* @__PURE__ */ defineComponent({
  name: "WuiCitationSources",
  inheritAttrs: false,
  props: {
    /** The heading's level. */
    headingLevel: { type: Number as PropType<2 | 3 | 4 | 5 | 6>, default: 4 },
  },
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  setup(props, { attrs, slots }) {
    const root = CitationsContext.use("CitationSources");
    return () => {
      const controller = root.read();
      return h(
        "section",
        { ...partProps(controller.getSourcesProps(), attrs), class: [attrs.class] },
        [
          h(
            `h${props.headingLevel}`,
            { ...partProps(controller.getSourcesHeadingProps()) },
            controller.getSourcesLabel(),
          ),
          h(
            "ol",
            { ...partProps(controller.getSourcesListProps()) },
            slots.default?.() ??
              controller
                .getSources()
                .map((source) =>
                  h(Fragment, { key: source?.sourceId }, [
                    h(CitationSource, { sourceId: source?.sourceId }),
                  ]),
                ),
          ),
        ],
      );
    };
  },
});

/** One source: a link when its URL passes the policy (text otherwise), then its host and kind. */
export const CitationSource = /* @__PURE__ */ defineComponent({
  name: "WuiCitationSource",
  inheritAttrs: false,
  props: {
    /** The source's `sourceId`. */
    sourceId: { type: String, required: true },
  },
  setup(props, { attrs }) {
    const root = CitationsContext.use("CitationSource");
    return () => {
      const controller = root.read();
      return h(
        "li",
        { ...partProps(controller.getSourceProps(props.sourceId), attrs), class: [attrs.class] },
        [
          controller.getSource(props.sourceId)?.link !== undefined
            ? h("a", { ...partProps(controller.getSourceLinkProps(props.sourceId)) }, [
                controller.getSource(props.sourceId)?.title,
                controller.getSource(props.sourceId)?.newTab
                  ? h("span", { ...partProps(controller.getNewTabProps()) }, [
                      " ",
                      controller.getNewTabText(),
                    ])
                  : null,
              ])
            : h(
                "span",
                { ...partProps(controller.getSourceLinkProps(props.sourceId)) },
                controller.getSource(props.sourceId)?.title,
              ),
          !(controller.getSource(props.sourceId)?.host === "")
            ? [
                " ",
                h(
                  "span",
                  { ...partProps(controller.getSourceHostProps()) },
                  controller.getSource(props.sourceId)?.host,
                ),
              ]
            : null,
          " ",
          h(
            "span",
            { ...partProps(controller.getSourceKindProps()) },
            controller.getSource(props.sourceId)?.kind,
          ),
        ],
      );
    };
  },
});
