<script lang="ts">
import {
  Combobox,
  ComboboxContent,
  ComboboxInput,
  ComboboxItem,
  Field,
  FieldLabel,
  InputOTP,
} from "../../../index.ts";
</script>

<Field>
  <FieldLabel>Verification code</FieldLabel>
  <InputOTP length={4} pattern="numeric" />
</Field>
<Field error="Choose a city from the list.">
  <FieldLabel>City</FieldLabel>
  <Combobox>
    <ComboboxInput />
    <ComboboxContent>
      <ComboboxItem value="berlin">Berlin</ComboboxItem>
      <ComboboxItem value="paris">Paris</ComboboxItem>
    </ComboboxContent>
  </Combobox>
</Field>
