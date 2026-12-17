"use client";

import { InputNumber } from "@weiui/react";
import { useState } from "react";

export function InputNumberCurrencyDemo() {
  const [value, setValue] = useState(1234);
  return (
    <InputNumber
      value={value}
      onValueChange={setValue}
      formatOptions={{ style: "currency", currency: "USD" }}
    />
  );
}
