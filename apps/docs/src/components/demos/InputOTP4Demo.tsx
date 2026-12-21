"use client";

import { InputOTP } from "@weiui/react";
import { useState } from "react";

export function InputOTP4Demo() {
  const [value, setValue] = useState("");
  return <InputOTP length={4} value={value} onValueChange={setValue} />;
}
