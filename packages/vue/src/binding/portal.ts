/*
 * `Portal`: this runtime's own (the escape hatch: `escape-hatch.ts`, "Portal"), over Vue's
 * `Teleport`. Its content is rendered at the end of `container` (the page's `body` with none
 * given), or where it is written while `disabled`. Nothing is rendered on the server or before
 * the component is on the page, as a server has no `body` to render into; `disabled` content is
 * rendered there as any other.
 */
import {
  defineComponent,
  h,
  onMounted,
  type PropType,
  type SlotsType,
  shallowRef,
  Teleport,
  type VNode,
} from "vue";

export interface PortalProps {
  /** Portal target element. @default document.body */
  container?: Element | null;
  /** Renders the content where it is written, not in the target. @default false */
  disabled?: boolean;
}

export const Portal = defineComponent({
  props: {
    container: { type: Object as PropType<Element | null>, default: null },
    disabled: { type: Boolean, default: false },
  },
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  setup(props, { slots }) {
    const mounted = shallowRef(false);
    onMounted(() => {
      mounted.value = true;
    });
    return () => {
      if (props.disabled) return slots.default?.();
      if (!mounted.value) return null;
      return h(Teleport, { to: props.container ?? document.body }, slots.default?.() ?? []);
    };
  },
});
