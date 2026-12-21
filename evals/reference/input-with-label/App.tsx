import { Field, FieldDescription, FieldLabel, Input } from "@weiui/react";

export default function App() {
  return (
    <Field>
      <FieldLabel>Email address</FieldLabel>
      <Input type="email" />
      <FieldDescription>We never share it.</FieldDescription>
    </Field>
  );
}
