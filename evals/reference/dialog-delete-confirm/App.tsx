import { Dialog, DialogClose, DialogContent, DialogTitle, DialogTrigger } from "@weiui/react";

export default function App() {
  return (
    <Dialog>
      <DialogTrigger>Delete project</DialogTrigger>
      <DialogContent>
        <DialogTitle>Delete this project?</DialogTitle>
        <p style={{ color: "var(--wui-color-muted-foreground)" }}>This cannot be undone.</p>
        <DialogClose>Cancel</DialogClose>
      </DialogContent>
    </Dialog>
  );
}
