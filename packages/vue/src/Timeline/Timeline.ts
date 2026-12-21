// Generated from packages/core/src/blueprint/components/timeline.ts by packages/vue/scripts/generate.ts: change the blueprint, not this file.
// @generated fedc636fa44d27c9
import { semanticPart } from "@weiui/core";
import { defineComponent, h, type PropType, type SlotsType, type VNode } from "vue";
import { asChild } from "../binding/as-child";

/** Events in order, each a `TimelineItem`. */
export const Timeline = /* @__PURE__ */ defineComponent({
  name: "WuiTimeline",
  inheritAttrs: false,
  props: {
    /**
     * Where the content sits: after the dots (`default`, `left`), before them (`right`), or
     * alternating.
     */
    mode: {
      type: String as PropType<"default" | "alternate" | "left" | "right">,
      default: "default",
    },
    /**
     * Render the single child element in place of this part's own element, with the part's props
     * merged onto it; what the part would render inside it is the child's own.
     */
    asChild: Boolean,
  },
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  setup(props, { attrs, slots }) {
    return () => {
      return ((ownProps) =>
        props.asChild
          ? asChild(slots.default?.(), ownProps)
          : h("ol", ownProps, slots.default?.()))({
        ...semanticPart("timeline", "root"),
        ...attrs,
        "data-mode": props.mode,
        class: ["wui-timeline", attrs.class],
      });
    };
  },
});

/**
 * One event: its title, a description and a time (props or slots of those names); a `dot` slot
 * replaces the dot.
 */
export const TimelineItem = /* @__PURE__ */ defineComponent({
  name: "WuiTimelineItem",
  inheritAttrs: false,
  props: {
    /** Its title; the `title` slot can stand in for it. */
    title: String,
    /** Text under the title. */
    description: String,
    /** When it happened. */
    time: String,
    /** The colour of its dot. */
    color: {
      type: String as PropType<
        "default" | "primary" | "success" | "warning" | "destructive" | "info"
      >,
      default: "default",
    },
  },
  slots: Object as SlotsType<{
    dot?: () => VNode[];
    title?: () => VNode[];
    description?: () => VNode[];
    time?: () => VNode[];
    default?: () => VNode[];
  }>,
  setup(props, { attrs, slots }) {
    return () => {
      return h(
        "li",
        {
          ...attrs,
          "data-color": props.color === "destructive" ? "danger" : props.color,
          class: ["wui-timeline-item", attrs.class],
        },
        [
          h("div", { class: "wui-timeline-item__indicator" }, [
            slots.dot !== undefined
              ? h(
                  "div",
                  { class: ["wui-timeline-item__dot", "wui-timeline-item__dot--custom"] },
                  slots.dot?.(),
                )
              : h("div", { class: "wui-timeline-item__dot" }),
            h("div", { "aria-hidden": "true", class: "wui-timeline-item__line" }),
          ]),
          h("div", { class: "wui-timeline-item__content" }, [
            h("div", { class: "wui-timeline-item__title" }, slots.title?.() ?? props.title),
            slots.description !== undefined || props.description !== undefined
              ? h(
                  "div",
                  { class: "wui-timeline-item__description" },
                  slots.description?.() ?? props.description,
                )
              : null,
            slots.time !== undefined || props.time !== undefined
              ? h("div", { class: "wui-timeline-item__time" }, slots.time?.() ?? props.time)
              : null,
            slots.default?.(),
          ]),
        ],
      );
    };
  },
});
