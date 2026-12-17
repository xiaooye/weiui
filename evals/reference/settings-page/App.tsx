import {
  Button,
  Field,
  FieldLabel,
  Input,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Switch,
} from "@weiui/react";
import { useState } from "react";

export default function App() {
  const [theme, setTheme] = useState("system");
  const [saved, setSaved] = useState(false);
  return (
    <form
      aria-label="Settings"
      onSubmit={(event) => {
        event.preventDefault();
        setSaved(true);
      }}
      style={{ display: "grid", gap: "var(--wui-spacing-4)", maxInlineSize: "28rem" }}
    >
      <Field>
        <FieldLabel>Display name</FieldLabel>
        <Input name="displayName" />
      </Field>
      <Switch label="Email notifications" />
      <Select value={theme} onValueChange={setTheme}>
        <SelectTrigger aria-label="Theme">
          <SelectValue placeholder="Theme" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="light">Light</SelectItem>
          <SelectItem value="dark">Dark</SelectItem>
          <SelectItem value="system">System</SelectItem>
        </SelectContent>
      </Select>
      <Button type="submit">Save</Button>
      {saved ? <p role="status">Settings saved</p> : null}
    </form>
  );
}
