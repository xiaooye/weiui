import { defineComponent, h, type SlotsType, type VNode } from "vue";
import { useChoice } from "../Checkbox/use-choice";

export const Switch = defineComponent({
  name: "WuiSwitch",
  inheritAttrs: false,
  props: {
    /** Whether it is on (`v-model:checked`), when the owner holds it. */
    checked: { type: Boolean, default: undefined },
    /** On at first, when the switch holds its own state. */
    defaultChecked: Boolean,
    disabled: Boolean,
    invalid: Boolean,
    /** The visible label; the default slot can stand in for it. */
    label: String,
    /** The input's ID, which the label points at. Generated when absent. */
    id: String,
  },
  emits: { "update:checked": (_checked: boolean) => true },
  slots: Object as SlotsType<{ default?: (state: { checked: boolean }) => VNode[] }>,
  setup(props, { attrs, emit, slots }) {
    const choice = useChoice("switch", props, attrs, (checked) => emit("update:checked", checked));
    return () => {
      const label = slots.default?.({ checked: choice.read().isChecked() }) ?? props.label;
      return h("div", { ...choice.root(), class: ["wui-switch", attrs.class] }, [
        h("span", { class: "wui-switch__control" }, [
          h("input", { ...choice.input(), class: "wui-switch__input" }),
        ]),
        label === undefined
          ? null
          : h("label", { ...choice.label(), class: "wui-switch__label" }, label),
      ]);
    };
  },
});
