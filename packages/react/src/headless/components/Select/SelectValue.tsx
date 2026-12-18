import { useStrings } from "../../../provider/WeiUIProvider";
import { useSelectContext } from "./SelectContext";

export interface SelectValueProps {
  placeholder?: string;
}

export function SelectValue({ placeholder }: SelectValueProps) {
  const { controller, declaredLabels, value } = useSelectContext();
  const { strings } = useStrings("select");
  const label = controller.getSelectedItem()?.label ?? declaredLabels.get(value);
  return <span>{label || (placeholder ?? strings.placeholder)}</span>;
}
