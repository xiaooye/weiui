import { Button, Field, FieldLabel, Input } from "@weiui/react";
import { type FormEvent, useState } from "react";

interface Errors {
  email?: string;
  password?: string;
}

export default function App() {
  const [errors, setErrors] = useState<Errors>({});
  const [done, setDone] = useState(false);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const next: Errors = {};
    if (!String(data.get("email") ?? "").includes("@")) next.email = "Enter a valid email address";
    if (String(data.get("password") ?? "").length < 8) next.password = "Use at least 8 characters";
    setErrors(next);
    setDone(Object.keys(next).length === 0);
  }

  return (
    <form noValidate onSubmit={submit} style={{ display: "grid", gap: "var(--wui-spacing-4)" }}>
      <Field>
        <FieldLabel>Name</FieldLabel>
        <Input name="name" />
      </Field>
      <Field error={errors.email}>
        <FieldLabel>Email</FieldLabel>
        <Input name="email" type="email" />
      </Field>
      <Field error={errors.password}>
        <FieldLabel>Password</FieldLabel>
        <Input name="password" type="password" />
      </Field>
      <Button type="submit">Create account</Button>
      {done ? <p role="status">Account created</p> : null}
    </form>
  );
}
