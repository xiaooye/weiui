import { Alert } from "@weiui/react";

export default function App() {
  return (
    <div>
      <Alert variant="success">Saved</Alert>
      <Alert variant="warning">Disk almost full</Alert>
      <Alert variant="error">Upload failed</Alert>
    </div>
  );
}
