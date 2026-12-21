import { Download } from "@weiui/icons/react";
import { Button } from "@weiui/react";

export default function App() {
  return (
    <Button style={{ display: "inline-flex", alignItems: "center", gap: "var(--wui-spacing-2)" }}>
      <Download aria-hidden="true" />
      <span style={{ marginInlineStart: "var(--wui-spacing-2)" }}>Download report</span>
    </Button>
  );
}
