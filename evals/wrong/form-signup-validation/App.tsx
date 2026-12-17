import { Button, Input } from "@weiui/react";
import { useState } from "react";

export default function App() {
  const [email, setEmail] = useState("");
  return (
    <form>
      <Input placeholder="Name" />
      <Input placeholder="Email" type="email" value={email} />
      <Input placeholder="Password" type="password" />
      <Button type="submit">Create account</Button>
    </form>
  );
}
