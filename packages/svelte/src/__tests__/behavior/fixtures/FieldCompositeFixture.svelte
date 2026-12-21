<script lang="ts">
import {
  DatePicker,
  Field,
  FieldLabel,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Slider,
} from "../../../index.ts";
</script>

<Field>
  <FieldLabel>Volume</FieldLabel>
  <Slider defaultValue={[40]} />
</Field>
<Field>
  <FieldLabel>Due date</FieldLabel>
  <DatePicker />
</Field>
<Field>
  <FieldLabel>Role</FieldLabel>
  <Select>
    <SelectTrigger>
      <SelectValue placeholder="Pick one…" />
    </SelectTrigger>
    <SelectContent>
      <SelectItem value="designer">Designer</SelectItem>
      <SelectItem value="developer">Developer</SelectItem>
    </SelectContent>
  </Select>
</Field>
