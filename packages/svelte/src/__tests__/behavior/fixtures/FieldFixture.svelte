<script lang="ts">
import { Field, FieldDescription, FieldLabel, Input } from "../../../index.ts";

let username = $state("");
let error: string | undefined = $state();
</script>

<Field required {error}>
  <FieldLabel>Username</FieldLabel>
  <Input bind:value={username} />
  <FieldDescription>Letters and digits only.</FieldDescription>
</Field>
<button
  type="button"
  onclick={() => (error = username.length < 3 ? "Use at least 3 characters." : undefined)}
>
  Check
</button>
<Field error="Enter a valid email.">
  <FieldLabel>Email</FieldLabel>
  <Input defaultValue="me@" />
</Field>
<Field disabled>
  <FieldLabel>Plan</FieldLabel>
  <Input />
</Field>
