import { semanticPart } from "@weiui/core";
import { defineComponent, h, type SlotsType, type VNode } from "vue";

/**
 * A component with no behavior: one element, styled by `@weiui/css` from its class, and carrying
 * its variant and size as WeiUI's data attributes. Attributes fall through onto it.
 */
export function defineVisual(name: string, tag: string) {
  const component = name.replace(/(?<=[a-z])(?=[A-Z])/g, "-").toLowerCase();
  return defineComponent({
    name: `Wui${name}`,
    props: { variant: String, size: String },
    slots: Object as SlotsType<{ default?: () => VNode[] }>,
    setup(props, { slots }) {
      return () =>
        h(
          tag,
          {
            ...semanticPart(component, "root", { variant: props.variant, size: props.size }),
            class: [
              `wui-${component}`,
              props.variant && `wui-${component}--${props.variant}`,
              props.size && `wui-${component}--${props.size}`,
            ],
          },
          slots.default?.(),
        );
    },
  });
}
