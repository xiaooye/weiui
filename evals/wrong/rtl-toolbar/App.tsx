import { Button } from "@weiui/react";

export default function App() {
  return (
    <header style={{ display: "flex", justifyContent: "space-between", paddingLeft: 16 }}>
      <h1>Projects</h1>
      <Button style={{ marginLeft: 16, textAlign: "left" }}>New</Button>
    </header>
  );
}
