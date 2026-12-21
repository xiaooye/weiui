import { AiProvider, Confirmation } from "@weiui/react/ai";
import { useState } from "react";

export default function App() {
  const [status, setStatus] = useState<"pending" | "approved" | "denied">("pending");
  return (
    <AiProvider>
      <Confirmation
        title="Delete 3 files?"
        description="The files will be removed from the workspace."
        destructive
        status={status}
        onApprove={() => setStatus("approved")}
        onDeny={() => setStatus("denied")}
      />
    </AiProvider>
  );
}
