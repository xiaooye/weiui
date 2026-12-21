import { Button } from "@weiui/react";

export default function App() {
  return (
    <header
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        paddingInline: "var(--wui-spacing-4)",
        gap: "var(--wui-spacing-3)",
      }}
    >
      <h1>Projects</h1>
      <Button style={{ marginInlineStart: "var(--wui-spacing-4)" }}>New</Button>
    </header>
  );
}
