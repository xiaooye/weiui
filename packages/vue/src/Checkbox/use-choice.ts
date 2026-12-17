import { createChoiceController } from "@weiui/core";
import { nextTick, ref, useId, watchPostEffect } from "vue";
import { partProps } from "../binding/part-props";
import { useCoreController } from "../binding/use-core-controller";

export interface ChoiceProps {
  readonly checked: boolean | undefined;
  readonly defaultChecked: boolean;
  readonly indeterminate?: boolean | undefined;
  readonly disabled: boolean;
  readonly invalid: boolean;
  readonly id: string | undefined;
}

/**
 * A checkbox or a switch as a native checkbox input beside its label. `class` and `style` go on
 * the root; every other attribute and listener on the input (`name`, `value`, `required`,
 * `@change`), as the element a form and a consumer address.
 */
export function useChoice(
  component: "checkbox" | "switch",
  props: ChoiceProps,
  attrs: Readonly<Record<string, unknown>>,
  emit: (checked: boolean) => void,
) {
  const generatedId = useId();
  const input = ref<HTMLInputElement | null>(null);
  const { controller, read } = useCoreController(() =>
    createChoiceController({
      component,
      control: "input",
      id: () => props.id ?? generatedId,
      defaultChecked: props.defaultChecked,
      checked: () => props.checked,
      indeterminate: () => props.indeterminate,
      disabled: () => props.disabled,
      invalid: () => props.invalid,
      onCheckedChange: emit,
    }),
  );
  // The mixed state is a property of the input, not an attribute.
  watchPostEffect(() => {
    const mixed = read().isIndeterminate();
    if (input.value) input.value.indeterminate = mixed;
  });
  // The browser toggles the input itself: where the owner keeps its state, the input shows it.
  const resync = () =>
    nextTick().then(() => {
      if (input.value) input.value.checked = controller.isChecked();
    });
  return {
    read,
    root: () => partProps(read().getRootProps(), { style: attrs.style }),
    input: () => {
      const { class: _class, style: _style, ...own } = attrs;
      const props = partProps(read().getInputProps(), own);
      const changed = props.onChange as (event: Event) => void;
      return {
        ...props,
        ref: input,
        onChange: (event: Event) => {
          changed(event);
          resync();
        },
      };
    },
    label: () => partProps(read().getLabelProps()),
  };
}
