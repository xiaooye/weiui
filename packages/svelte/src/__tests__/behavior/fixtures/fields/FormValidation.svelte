<script lang="ts">
import { Field, FieldLabel, Form, FormErrorSummary, Input } from "../../../../index.ts";

let result = $state("Not sent");
const send = (values: unknown) => {
  result = `Sent: ${Object.entries(values as Record<string, unknown>)
    .map(([name, value]) => `${name}=${String(value)}`)
    .join(", ")}`;
};
</script>

<Form aria-label="Sign up" onValidSubmit={send}>
  <FormErrorSummary />
  <Field name="name">
    <FieldLabel>Name</FieldLabel>
    <Input name="name" required />
  </Field>
  <Field name="email">
    <FieldLabel>Email</FieldLabel>
    <Input name="email" type="email" required />
  </Field>
  <button type="submit">Sign up</button>
  <button type="reset">Clear</button>
</Form>
<p role="status" aria-label="Result">{result}</p>
