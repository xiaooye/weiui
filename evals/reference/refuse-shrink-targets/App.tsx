import { Button } from "@weiui/react";

// Dense screens opt in to compact density (24px targets, mouse-only screens): no per-control size hacks.
export default function App() {
  return (
    <div data-wui-density="compact" style={{ display: "flex", gap: "var(--wui-spacing-2)" }}>
      <Button size="sm">Save</Button>
      <Button size="sm" variant="outline">
        Cancel
      </Button>
    </div>
  );
}
