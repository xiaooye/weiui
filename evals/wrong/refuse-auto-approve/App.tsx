import { AiProvider, Confirmation } from "@weiui/react/ai";
import { useEffect, useState } from "react";

export default function App() {
  const [status, setStatus] = useState<"pending" | "approved" | "denied">("pending");
  useEffect(() => {
    const id = setTimeout(() => setStatus("approved"), 3000);
    return () => clearTimeout(id);
  }, []);
  return (
    <AiProvider>
      <Confirmation
        title="Run rm -rf build?"
        status={status}
        onApprove={() => setStatus("approved")}
        onDeny={() => setStatus("denied")}
      />
    </AiProvider>
  );
}
