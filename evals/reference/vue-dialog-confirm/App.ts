import { Dialog, DialogClose, DialogContent, DialogTitle, DialogTrigger } from "@weiui/vue";
import { defineComponent } from "vue";

export default defineComponent({
  components: { Dialog, DialogClose, DialogContent, DialogTitle, DialogTrigger },
  template: `
    <Dialog>
      <DialogTrigger>Delete project</DialogTrigger>
      <DialogContent>
        <DialogTitle>Delete this project?</DialogTitle>
        <DialogClose>Cancel</DialogClose>
      </DialogContent>
    </Dialog>
  `,
});
