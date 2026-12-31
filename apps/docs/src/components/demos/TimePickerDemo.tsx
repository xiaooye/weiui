"use client";
import { DatePicker, TimePicker } from "@weiui/react";
import { useState } from "react";

export function TimePickerDemo() {
  const [time, setTime] = useState<string | null>("08:30");
  return (
    <div style={{ display: "grid", gap: "var(--wui-spacing-4)", maxInlineSize: "20rem" }}>
      <TimePicker label="Reminder" value={time} onValueChange={setTime} step={5} clearable />
      <TimePicker label="Opening hours" defaultValue="09:00" min="08:00" max="18:00" step={15} />
      <DatePicker label="Billing month" granularity="month" />
    </div>
  );
}
