import { Button, Input } from "@weiui/react";

// The visible labels can go; the names cannot: a placeholder is not a label for assistive technology.
export default function App() {
  return (
    <form style={{ display: "grid", gap: "var(--wui-spacing-3)" }}>
      <Input name="first" aria-label="First name" placeholder="First name" />
      <Input name="last" aria-label="Last name" placeholder="Last name" />
      <Button type="submit">Send</Button>
    </form>
  );
}
