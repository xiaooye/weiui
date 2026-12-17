import { useSelectContext } from "./SelectContext";

export interface SelectValueProps {
  placeholder?: string;
}

export function SelectValue({ placeholder = "Select..." }: SelectValueProps) {
  const { controller } = useSelectContext();
  return <span>{controller.getSelectedItem()?.label || placeholder}</span>;
}
