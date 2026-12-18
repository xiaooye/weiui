<script lang="ts">
import { Field, FieldLabel, Input } from "../../../index.ts";
import FormHarness from "./FormHarness.svelte";
</script>

<FormHarness>
  <Field>
    <FieldLabel>Search</FieldLabel>
    <Input name="q" clearable />
  </Field>
  <Field>
    <FieldLabel>Password</FieldLabel>
    <Input name="password" type="password" revealable />
  </Field>
  <Field>
    <FieldLabel>Headline</FieldLabel>
    <Input name="headline" maxLength={20} showCount />
  </Field>
  <Field>
    <FieldLabel>Account</FieldLabel>
    <Input name="account" readOnly clearable defaultValue="ada-42" />
  </Field>
  <Field>
    <FieldLabel>Coupon</FieldLabel>
    <Input name="coupon" disabled defaultValue="SAVE10" />
  </Field>
</FormHarness>
