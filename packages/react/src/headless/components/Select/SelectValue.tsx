import { useSelectContext } from "./SelectContext";

export interface SelectValueProps {
  placeholder?: string;
}

export function SelectValue({ placeholder = "Select..." }: SelectValueProps) {
  const { controller, declaredLabels, value } = useSelectContext();
  const label = controller.getSelectedItem()?.label ?? declaredLabels.get(value);
  return <span>{label || placeholder}</span>;
}
