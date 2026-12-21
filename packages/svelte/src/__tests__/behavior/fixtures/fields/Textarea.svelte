<script lang="ts">
import { Field, FieldLabel, Textarea } from "../../../../index.ts";
import FormHarness from "../FormHarness.svelte";
</script>

<FormHarness>
  <Field>
    <FieldLabel>Comment</FieldLabel>
    <Textarea name="comment" maxLength={140} showCount />
  </Field>
  <Field>
    <FieldLabel>Notes</FieldLabel>
    <Textarea name="notes" readonly defaultValue="Fixed" />
  </Field>
  <Field>
    <FieldLabel>Archive</FieldLabel>
    <Textarea name="archive" disabled />
  </Field>
</FormHarness>
