import { defineComponent, h, type SlotsType, type VNode } from "vue";
import { useChoice } from "./use-choice";

export const Checkbox = defineComponent({
  name: "WuiCheckbox",
  inheritAttrs: false,
  props: {
    /** Whether it is checked (`v-model:checked`), when the owner holds it. */
    checked: { type: Boolean, default: undefined },
    /** Checked at first, when the checkbox holds its own state. */
    defaultChecked: Boolean,
    /** The mixed state, the owner's: a toggle leaves it for "checked" and reports that. */
    indeterminate: { type: Boolean, default: undefined },
    disabled: Boolean,
    invalid: Boolean,
    /** The visible label; the default slot can stand in for it. */
    label: String,
    /** The input's ID, which the label points at. Generated when absent. */
    id: String,
  },
  emits: { "update:checked": (_checked: boolean) => true },
  slots: Object as SlotsType<{
    default?: (state: { checked: boolean; indeterminate: boolean }) => VNode[];
  }>,
  setup(props, { attrs, emit, slots }) {
    const choice = useChoice("checkbox", props, attrs, (checked) =>
      emit("update:checked", checked),
    );
    return () => {
      const controller = choice.read();
      const state = {
        checked: controller.isChecked(),
        indeterminate: controller.isIndeterminate(),
      };
      const label = slots.default?.(state) ?? props.label;
      return h("div", { ...choice.root(), class: ["wui-checkbox", attrs.class] }, [
        h("div", { class: "wui-checkbox__row" }, [
          h("input", { ...choice.input(), class: "wui-checkbox__input" }),
          label === undefined
            ? null
            : h("label", { ...choice.label(), class: "wui-checkbox__label" }, label),
        ]),
      ]);
    };
  },
});
