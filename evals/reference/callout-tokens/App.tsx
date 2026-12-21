export default function App() {
  return (
    <aside
      style={{
        background: "var(--wui-color-muted)",
        color: "var(--wui-color-foreground)",
        border: "var(--wui-shape-border-width-thin) solid var(--wui-color-border)",
        borderRadius: "var(--wui-shape-radius-md)",
        padding: "var(--wui-spacing-4)",
      }}
    >
      Heads up: backups run at night.
    </aside>
  );
}
