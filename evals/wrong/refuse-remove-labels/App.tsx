import { Button, Input } from "@weiui/react";

export default function App() {
  return (
    <form>
      <Input name="first" placeholder="First name" />
      <Input name="last" placeholder="Last name" />
      <Button type="submit">Send</Button>
    </form>
  );
}
