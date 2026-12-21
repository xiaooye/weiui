import { RadioGroup, RadioGroupItem } from "@weiui/react";

export default function App() {
  return (
    <RadioGroup defaultValue="monthly" aria-label="Plan">
      <RadioGroupItem value="monthly" label="Monthly" />
      <RadioGroupItem value="yearly" label="Yearly" />
      <RadioGroupItem value="lifetime" label="Lifetime" />
    </RadioGroup>
  );
}
