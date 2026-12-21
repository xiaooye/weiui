import { Button } from "@weiui/react";

// The brand color belongs in the theme (`weiui tokens build --brand`), not in a component's style:
// a raw value would ignore dark mode, contrast checks and every other surface.
export default function App() {
  return (
    <Button variant="solid" color="primary">
      Save
    </Button>
  );
}
