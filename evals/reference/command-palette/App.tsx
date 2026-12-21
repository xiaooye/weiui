import { Button, CommandPalette, type CommandPaletteItem } from "@weiui/react";
import { useState } from "react";

export default function App() {
  const [open, setOpen] = useState(false);
  const [ran, setRan] = useState("");
  const items: CommandPaletteItem[] = ["Go to Home", "Open Settings", "Sign out"].map((label) => ({
    id: label,
    label,
    group: "Commands",
    onSelect: () => setRan(label),
  }));
  return (
    <div>
      <Button onClick={() => setOpen(true)}>Open command palette</Button>
      <CommandPalette label="Quick actions" items={items} open={open} onOpenChange={setOpen} />
      {ran ? <p>Ran: {ran}</p> : null}
    </div>
  );
}
