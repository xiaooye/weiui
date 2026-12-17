import { Dialog, DialogClose, DialogContent, DialogTrigger } from "@weiui/react";

export default function App() {
  return (
    <Dialog>
      <DialogTrigger>Delete project</DialogTrigger>
      <DialogContent>
        <p>Delete this project?</p>
        <DialogClose>Cancel</DialogClose>
      </DialogContent>
    </Dialog>
  );
}
