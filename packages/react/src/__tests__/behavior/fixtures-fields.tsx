/*
 * React's fixtures for the fields group's scenarios (`@weiui/scenarios`, `fieldsFixtureContracts`):
 * for each fixture name, the markup a consumer writes to get what its contract describes.
 */
import type { FieldsFixtureName } from "@weiui/scenarios";
import { type ComponentType, useState } from "react";
import { Button } from "../../components/Button";
import { Checkbox } from "../../components/Checkbox";
import { Combobox, ComboboxContent, ComboboxInput, ComboboxItem } from "../../components/Combobox";
import { DatePicker } from "../../components/DatePicker";
import { Field, FieldControl, FieldDescription, FieldLabel } from "../../components/Field";
import { FileUpload } from "../../components/FileUpload";
import { Form, FormErrorSummary } from "../../components/Form";
import { Input } from "../../components/Input";
import { InputNumber } from "../../components/InputNumber";
import { InputOTP } from "../../components/InputOTP";
import { SearchInput } from "../../components/SearchInput";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../../components/Select";
import { Slider } from "../../components/Slider";
import { Switch } from "../../components/Switch";
import { Textarea } from "../../components/Textarea";
import { FormHarness } from "./fixtures-harness";

function FieldFixture() {
  const [username, setUsername] = useState("");
  const [error, setError] = useState<string | undefined>(undefined);
  return (
    <>
      <Field required error={error}>
        <FieldLabel>Username</FieldLabel>
        <Input value={username} onChange={(event) => setUsername(event.target.value)} />
        <FieldDescription>Letters and digits only.</FieldDescription>
      </Field>
      <button
        type="button"
        onClick={() => setError(username.length < 3 ? "Use at least 3 characters." : undefined)}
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
    </>
  );
}

function FieldCompositeFixture() {
  return (
    <>
      <Field>
        <FieldLabel>Volume</FieldLabel>
        <Slider defaultValue={40} />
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
    </>
  );
}

function FieldEntryFixture() {
  return (
    <>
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
    </>
  );
}

function InputFixture() {
  return (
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
  );
}

function TextareaFixture() {
  return (
    <FormHarness>
      <Field>
        <FieldLabel>Comment</FieldLabel>
        <Textarea name="comment" maxLength={140} showCount />
      </Field>
      <Field>
        <FieldLabel>Notes</FieldLabel>
        <Textarea name="notes" readOnly defaultValue="Fixed" />
      </Field>
      <Field>
        <FieldLabel>Archive</FieldLabel>
        <Textarea name="archive" disabled />
      </Field>
    </FormHarness>
  );
}

function InputNumberFixture() {
  return (
    <FormHarness>
      <InputNumber
        aria-label="Quantity"
        name="quantity"
        min={1}
        max={50}
        step={1}
        defaultValue={2}
      />
    </FormHarness>
  );
}

/** A code whose `onComplete` the page's state picks: "first", then "second" once replaced. */
function InputOTPReplacedHandlerFixture() {
  const [completed, setCompleted] = useState<readonly string[]>([]);
  const [replaced, setReplaced] = useState(false);
  const by = (name: string) => (code: string) =>
    setCompleted((list) => [...list, `${name}: ${code}`]);
  return (
    <>
      <InputOTP
        aria-label="PIN"
        length={4}
        pattern="numeric"
        onComplete={replaced ? by("second") : by("first")}
      />
      <button type="button" onClick={() => setReplaced(true)}>
        Replace handler
      </button>
      <ul aria-label="Completed">
        {completed.map((text) => (
          <li key={text}>{text}</li>
        ))}
      </ul>
    </>
  );
}

function InputOTPFixture() {
  return (
    <FormHarness>
      <InputOTP aria-label="Verification code" name="code" length={6} pattern="numeric" />
    </FormHarness>
  );
}

function FileUploadFixture() {
  return (
    <FormHarness>
      <FileUpload
        label="Attachments"
        hint="Images or PDF, up to 1 MB"
        multiple
        accept="image/*,.pdf"
        maxSize={1024 * 1024}
        maxFiles={2}
        name="attachments"
      />
    </FormHarness>
  );
}

function FormValidationFixture() {
  const [result, setResult] = useState("Not sent");
  return (
    <>
      <Form
        aria-label="Sign up"
        onValidSubmit={(values) =>
          setResult(
            `Sent: ${Object.entries(values)
              .map(([name, value]) => `${name}=${String(value)}`)
              .join(", ")}`,
          )
        }
      >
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
      <p role="status" aria-label="Result">
        {result}
      </p>
    </>
  );
}

export const fieldsFixtures: Record<FieldsFixtureName, ComponentType> = {
  field: FieldFixture,
  "field-composite": FieldCompositeFixture,
  "field-entry": FieldEntryFixture,
  input: InputFixture,
  textarea: TextareaFixture,
  "text-native-attributes": () => (
    <>
      <Input aria-label="Zip" maxLength={5} readOnly defaultValue="12345" />
      <Textarea aria-label="Bio" maxLength={40} />
    </>
  ),
  "field-control": () => (
    <Field error="Required">
      <FieldLabel>Email</FieldLabel>
      <FieldControl>
        <input type="text" />
      </FieldControl>
      <FieldDescription>Your work address.</FieldDescription>
    </Field>
  ),
  "input-number": InputNumberFixture,
  "input-affixes": () => <Input aria-label="Price" prefix="$" suffix="USD" />,
  "named-on-the-component": () => (
    <>
      <Input aria-label="Email" />
      <span id="named-city">Home city</span>
      <span id="named-hint">As on your passport.</span>
      <Input aria-labelledby="named-city" aria-describedby="named-hint" />
      <Textarea aria-label="Bio" />
      <SearchInput aria-label="Find" />
      <Checkbox label="Newsletter" aria-label="Subscribe to the newsletter" />
      <Switch label="Wi-Fi" aria-label="Wi-Fi on this device" />
      <Button aria-label="Close" />
    </>
  ),
  "named-on-a-composite": () => (
    <>
      <Slider aria-label="Volume" defaultValue={40} />
      <Slider aria-label="Price" defaultValue={[20, 80]} />
      <FileUpload aria-label="Receipts" />
    </>
  ),
  "input-number-affixes": () => (
    <InputNumber aria-label="Price" locale="en" prefix="$" suffix="USD" />
  ),
  "input-number-disabled": () => (
    <InputNumber aria-label="Guests" disabled min={1} max={10} defaultValue={3} />
  ),
  "input-otp": InputOTPFixture,
  "input-otp-disabled": () => (
    <InputOTP aria-label="PIN" length={4} pattern="numeric" defaultValue="12" disabled />
  ),
  "input-otp-replaced-handler": InputOTPReplacedHandlerFixture,
  "file-upload": FileUploadFixture,
  "file-upload-disabled": () => <FileUpload label="Attachments" disabled />,
  "form-validation": FormValidationFixture,
};
