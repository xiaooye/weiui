/*
 * Vue's fixtures for the scenarios of the text, number and file fields, and of a form that
 * validates them (`field` and `input` are the pilot's).
 */
import type { FixtureName } from "@weiui/scenarios";
import { type Component, ref } from "vue";
import { fixture } from "./shared";

export const fieldsFixtures: Partial<Record<FixtureName, Component>> = {
  // The plain HTML spelling, as a consumer writes it: lowercase, no hyphen, no binding.
  "text-native-attributes": fixture(`
    <Input aria-label="Zip" maxlength="5" readonly default-value="12345" />
    <Textarea aria-label="Bio" maxlength="40" />
  `),
  textarea: fixture(`
    <FormHarness>
      <Field>
        <FieldLabel>Comment</FieldLabel>
        <Textarea name="comment" :max-length="140" show-count />
      </Field>
      <Field>
        <FieldLabel>Notes</FieldLabel>
        <Textarea name="notes" readonly default-value="Fixed" />
      </Field>
      <Field>
        <FieldLabel>Archive</FieldLabel>
        <Textarea name="archive" disabled />
      </Field>
    </FormHarness>
  `),
  "field-control": fixture(`
    <Field error="Required">
      <FieldLabel>Email</FieldLabel>
      <FieldControl><input type="text" /></FieldControl>
      <FieldDescription>Your work address.</FieldDescription>
    </Field>
  `),
  "input-number": fixture(`
    <FormHarness>
      <InputNumber aria-label="Quantity" name="quantity" :min="1" :max="50" :step="1" :default-value="2" />
    </FormHarness>
  `),
  "input-affixes": fixture(`
    <Input aria-label="Price">
      <template #prefix>$</template>
      <template #suffix>USD</template>
    </Input>
  `),
  "named-on-the-component": fixture(`
    <Input aria-label="Email" />
    <span id="named-city">Home city</span>
    <span id="named-hint">As on your passport.</span>
    <Input aria-labelledby="named-city" aria-describedby="named-hint" />
    <Textarea aria-label="Bio" />
    <SearchInput aria-label="Find" />
    <Checkbox label="Newsletter" aria-label="Subscribe to the newsletter" />
    <Switch label="Wi-Fi" aria-label="Wi-Fi on this device" />
    <Button aria-label="Close" />
  `),
  "named-on-a-composite": fixture(`
    <Slider aria-label="Volume" :default-value="40" />
    <Slider aria-label="Price" :default-value="[20, 80]" />
    <FileUpload aria-label="Receipts" />
  `),
  "input-number-affixes": fixture(`
    <InputNumber aria-label="Price" locale="en">
      <template #prefix>$</template>
      <template #suffix>USD</template>
    </InputNumber>
  `),
  "input-number-disabled": fixture(`
    <InputNumber aria-label="Guests" disabled :min="1" :max="10" :default-value="3" />
  `),
  "input-otp": fixture(`
    <FormHarness>
      <InputOTP aria-label="Verification code" name="code" :length="6" pattern="numeric" />
    </FormHarness>
  `),
  "input-otp-disabled": fixture(`
    <InputOTP aria-label="PIN" :length="4" pattern="numeric" default-value="12" disabled />
  `),
  // The handler bound as a value the page's state picks, as `:on-complete="handler"` is written.
  "input-otp-replaced-handler": fixture(
    `
    <InputOTP aria-label="PIN" :length="4" pattern="numeric" :on-complete="replaced ? second : first" />
    <button type="button" @click="replaced = true">Replace handler</button>
    <ul aria-label="Completed">
      <li v-for="(text, index) in completed" :key="index">{{ text }}</li>
    </ul>
  `,
    () => {
      const completed = ref<string[]>([]);
      const replaced = ref(false);
      const by = (name: string) => (code: string) => {
        completed.value = [...completed.value, `${name}: ${code}`];
      };
      return { completed, replaced, first: by("first"), second: by("second") };
    },
  ),
  "file-upload": fixture(`
    <FormHarness>
      <FileUpload
        label="Attachments"
        hint="Images or PDF, up to 1 MB"
        multiple
        accept="image/*,.pdf"
        :max-size="1048576"
        :max-files="2"
        name="attachments"
      />
    </FormHarness>
  `),
  "file-upload-disabled": fixture(`<FileUpload label="Attachments" disabled />`),
  "form-validation": fixture(
    `
    <Form aria-label="Sign up" @valid-submit="send">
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
    <p role="status" aria-label="Result">{{ result }}</p>
  `,
    () => {
      const result = ref("Not sent");
      const send = (values: Record<string, unknown>) => {
        result.value = `Sent: ${Object.entries(values)
          .map(([name, value]) => `${name}=${String(value)}`)
          .join(", ")}`;
      };
      return { result, send };
    },
  ),
};
