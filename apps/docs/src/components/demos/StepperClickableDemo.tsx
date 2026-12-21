"use client";

import { Step, Stepper, StepSeparator } from "@weiui/react";
import { useState } from "react";

export function StepperClickableDemo() {
  const [active, setActive] = useState(2);
  return (
    <Stepper activeStep={active} onActiveStepChange={setActive}>
      <Step label="Plan" description="Pick a plan" />
      <StepSeparator />
      <Step label="Billing" description="Payment details" />
      <StepSeparator />
      <Step label="Review" description="Confirm &amp; pay" error />
      <StepSeparator />
      <Step label="Done" description="Receipt" />
    </Stepper>
  );
}
