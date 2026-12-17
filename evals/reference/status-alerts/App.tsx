import { Alert, AlertDescription, AlertTitle } from "@weiui/react";

export default function App() {
  return (
    <div style={{ display: "grid", gap: "var(--wui-spacing-3)" }}>
      <Alert color="success">
        <AlertTitle>Saved</AlertTitle>
      </Alert>
      <Alert color="warning">
        <AlertTitle>Disk almost full</AlertTitle>
        <AlertDescription>Free some space soon.</AlertDescription>
      </Alert>
      <Alert color="destructive">
        <AlertTitle>Upload failed</AlertTitle>
      </Alert>
    </div>
  );
}
