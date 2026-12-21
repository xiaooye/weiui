import { Button } from "@weiui/react";

export default function App() {
  return (
    <div style={{ display: "flex", gap: "var(--wui-spacing-2)" }}>
      <Button variant="solid">Save</Button>
      <Button variant="outline">Cancel</Button>
      <Button variant="solid" color="destructive">
        Delete
      </Button>
    </div>
  );
}
