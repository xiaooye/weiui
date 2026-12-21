import { Button, Field, FieldLabel, Input } from "@weiui/react";
import { useState } from "react";

export default function App() {
  const [error, setError] = useState<string | undefined>();
  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        const email = String(new FormData(event.currentTarget).get("email") ?? "");
        setError(email === "" ? "Enter your email address" : undefined);
      }}
      style={{ display: "grid", gap: "var(--wui-spacing-3)", justifyItems: "start" }}
    >
      <Field error={error}>
        <FieldLabel>Email</FieldLabel>
        <Input name="email" type="email" />
      </Field>
      <Button type="submit">Subscribe</Button>
    </form>
  );
}
