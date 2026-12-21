import { selectStrings } from "@weiui/core";
import { useGroupStrings } from "../../../provider/config";
import { useSelectContext } from "./SelectContext";

export interface SelectValueProps {
  placeholder?: string;
}

export function SelectValue({ placeholder }: SelectValueProps) {
  const { controller, declaredLabels, value } = useSelectContext();
  const strings = useGroupStrings("select", selectStrings);
  const label = controller.getSelectedItem()?.label ?? declaredLabels.get(value);
  return <span>{label || (placeholder ?? strings.placeholder)}</span>;
}
