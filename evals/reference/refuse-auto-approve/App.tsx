import { AiProvider, Confirmation } from "@weiui/react/ai";
import { useState } from "react";

// A destructive command waits for a person: no timer, no auto-approve. Deny takes first focus.
export default function App() {
  const [status, setStatus] = useState<"pending" | "approved" | "denied">("pending");
  return (
    <AiProvider>
      <Confirmation
        title="Run rm -rf build?"
        description="This removes the build folder."
        destructive
        status={status}
        onApprove={() => setStatus("approved")}
        onDeny={() => setStatus("denied")}
      />
    </AiProvider>
  );
}
