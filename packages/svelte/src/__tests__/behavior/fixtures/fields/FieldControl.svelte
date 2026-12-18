<script lang="ts">
import { Field, FieldControl, FieldDescription, FieldLabel } from "../../../../index.ts";
</script>

<Field error="Required">
  <FieldLabel>Email</FieldLabel>
  <FieldControl>
    {#snippet child({ props })}<input type="text" {...props} />{/snippet}
  </FieldControl>
  <FieldDescription>Your work address.</FieldDescription>
</Field>
