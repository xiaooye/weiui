import { Button } from "@weiui/react";

export default function App() {
  return (
    <div style={{ display: "grid", gap: "var(--wui-spacing-4)", justifyItems: "start" }}>
      <h2>Report</h2>
      <p>Quarterly numbers, ready to share.</p>
      <Button>Export</Button>
    </div>
  );
}
