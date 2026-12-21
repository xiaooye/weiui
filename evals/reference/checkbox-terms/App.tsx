import { Button, Checkbox } from "@weiui/react";
import { useState } from "react";

export default function App() {
  const [accepted, setAccepted] = useState(false);
  return (
    <div style={{ display: "grid", gap: "var(--wui-spacing-3)", justifyItems: "start" }}>
      <Checkbox
        label="I accept the terms"
        checked={accepted}
        onChange={(event) => setAccepted(event.target.checked)}
      />
      <Button disabled={!accepted}>Continue</Button>
    </div>
  );
}
